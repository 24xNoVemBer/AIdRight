#!/usr/bin/env python3
"""Kiểm thử khóa Đ3B trên PostgreSQL local bằng hai giao dịch đồng thời."""

from __future__ import annotations

import argparse
import os
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from dataclasses import dataclass
from uuid import uuid4

from station_transaction_checks import (
    PgClientWrapper,
    PgError,
    assert_true,
    set_authenticated_role,
    validate_local_dsn,
    wait_for_blocking_pid,
)

OPEN = "select public.open_station_atomic($1, 2, $2)"
END = "select public.end_class_session($1::uuid)"
MERGE = "select public.resolve_temp_student($1::uuid, $2::uuid, $3::text)"
HEARTBEAT = "select public.station_heartbeat_atomic($1::uuid, $2::uuid, $3::uuid, 2)"
RECORD = """select public.record_station_result(
    $1::uuid, $2::uuid, $3::uuid, $4::uuid, 'cpr', 1::smallint, 'pass', null, '{}'
)"""
SET_MINOR = "update public.classes set under18 = true where id = $1::uuid"
NAME_STUDENT = "update public.students set display_name = 'Tên kiểm thử' where id = $1::uuid"


@dataclass(frozen=True)
class Fixture:
    class_id: str
    session_id: str
    station_id: str
    temp_id: str
    target_id: str
    qr_hash: str


def make_fixture(observer: PgClientWrapper, instructor_id: str) -> Fixture:
    fixture = Fixture(*(str(uuid4()) for _ in range(6)))
    observer.execute(
        """
        insert into public.classes (id, instructor_id, name) values ($1, $2, 'Lớp kiểm thử Đ3B');
        insert into public.class_sessions (id, class_id, kind, status, qr_token_hash, qr_expires_at)
        values ($3, $1, 'tap', 'dang-dien-ra', $4, now() + interval '5 minutes');
        insert into public.stations (id, class_session_id, number, token_hash) values ($5, $3, 1, $5);
        insert into public.students (id, class_id, code, is_temp)
        values ($6, $1, 'HV-TEMP', true), ($7, $1, 'HV-01', false);
        """,
        [fixture.class_id, instructor_id, fixture.session_id, fixture.qr_hash,
         fixture.station_id, fixture.temp_id, fixture.target_id],
    )
    return fixture


def begin_as(connection: PgClientWrapper, instructor_id: str | None) -> None:
    connection.execute("begin isolation level read committed")
    if instructor_id is None:
        connection.execute("set local role service_role")
    else:
        set_authenticated_role(connection, instructor_id)


def committed_statement(connection: PgClientWrapper, instructor_id: str | None, sql: str, params: list):
    begin_as(connection, instructor_id)
    try:
        result = connection.scalar(sql, params)
        connection.execute("commit")
        return result
    except PgError as exc:
        connection.execute("rollback")
        return exc


def check_overlap(observer, first, second, winner, contender):
    first_owner, first_sql, first_params = winner
    second_owner, second_sql, second_params = contender
    begin_as(first, first_owner)
    try:
        first_result = first.scalar(first_sql, first_params)
    except Exception:
        first.execute("rollback")
        raise

    with ThreadPoolExecutor(max_workers=1) as worker:
        pending = worker.submit(committed_statement, second, second_owner, second_sql, second_params)
        try:
            blockers = wait_for_blocking_pid(observer, second.backend_pid, first.backend_pid, timeout_sec=3)
        except Exception:
            first.execute("rollback")
            raise
        first.execute("commit")
        return first_result, pending.result(timeout=10), blockers


def expect_error(result, sqlstate: str, message: str) -> None:
    assert_true(
        isinstance(result, PgError) and result.sqlstate == sqlstate and result.message == message,
        f"Kỳ vọng {sqlstate} {message}, nhận {result!r}",
    )


def check_open(observer, first, second, owner: str) -> None:
    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, END, [fixture.session_id]), (None, OPEN, [fixture.qr_hash, str(uuid4())]))
    expect_error(result, "P0001", "qr_invalid")
    assert_true(observer.scalar(
        "select count(*) from public.stations where class_session_id = $1::uuid and number = 2",
        [fixture.session_id],
    ) == 0, "đóng buổi trước không được tạo trạm")
    print(f"[PASS] Đóng buổi trước từ chối mở trạm (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    opened, result, blockers = check_overlap(observer, first, second,
        (None, OPEN, [fixture.qr_hash, str(uuid4())]), (owner, END, [fixture.session_id]))
    assert_true(not isinstance(result, PgError), "đóng buổi sau mở trạm phải hoàn tất")
    assert_true(observer.scalar(
        "select closed_at is not null from public.stations where id = $1::uuid", [opened["station_id"]],
    ), "đóng buổi sau phải đóng trạm vừa mở")
    print(f"[PASS] Mở trạm trước vẫn bị đóng khi kết thúc buổi (pg_blocking_pids={blockers})")


def check_merge(observer, first, second, owner: str) -> None:
    fixture = make_fixture(observer, owner)
    record_id = str(uuid4())
    _, result, blockers = check_overlap(observer, first, second,
        (owner, MERGE, [fixture.temp_id, fixture.target_id, "Đối chiếu danh sách lớp"]),
        (None, RECORD, [record_id, fixture.session_id, fixture.station_id, fixture.temp_id]))
    expect_error(result, "P0001", "student_not_found")
    assert_true(observer.scalar(
        "select count(*) from public.turn_results where id = $1::uuid", [record_id],
    ) == 0, "không ghi lượt mới vào hồ sơ đã ghép")
    print(f"[PASS] Ghép trước từ chối lượt đến sau (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    record_id = str(uuid4())
    _, result, blockers = check_overlap(observer, first, second,
        (None, RECORD, [record_id, fixture.session_id, fixture.station_id, fixture.temp_id]),
        (owner, MERGE, [fixture.temp_id, fixture.target_id, "Đối chiếu danh sách lớp"]))
    assert_true(not isinstance(result, PgError), "ghép sau khi ghi phải hoàn tất")
    assert_true(observer.scalar(
        "select student_id::text from public.turn_results where id = $1::uuid", [record_id],
    ) == fixture.target_id, "lượt đã ghi phải được giữ theo hành vi ghép hiện có")
    print(f"[PASS] Ghi trước bảo toàn lượt qua thao tác ghép (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, MERGE, [fixture.temp_id, fixture.target_id, "Lý do ban đầu"]),
        (owner, MERGE, [fixture.temp_id, fixture.target_id, "Lý do lần gửi lại"]))
    assert_true(not isinstance(result, PgError), "ghép lại cùng cặp concurrent phải thành công")
    assert_true(observer.scalar(
        "select reason from private.student_identity_corrections where source_student_id = $1::uuid",
        [fixture.temp_id],
    ) == "Lý do ban đầu", "lần ghép lại không thay lý do audit ban đầu")
    print(f"[PASS] Ghép lại cùng cặp giữ một audit ban đầu (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, MERGE, [fixture.temp_id, fixture.target_id, "Đối chiếu mã mẫu"]),
        (None, HEARTBEAT, [fixture.session_id, fixture.station_id, fixture.temp_id]))
    expect_error(result, "22023", "invalid_student_id")
    print(f"[PASS] Ghép trước chặn heartbeat gán nguồn cũ (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (None, HEARTBEAT, [fixture.session_id, fixture.station_id, fixture.temp_id]),
        (owner, MERGE, [fixture.temp_id, fixture.target_id, "Đối chiếu mã mẫu"]))
    assert_true(not isinstance(result, PgError), "ghép chờ heartbeat phải hoàn tất")
    assert_true(observer.scalar(
        "select current_student_id::text from public.stations where id = $1::uuid", [fixture.station_id],
    ) == fixture.target_id, "ghép phải chuyển tham chiếu vận hành sang đích")
    print(f"[PASS] Heartbeat trước rồi ghép chuyển trạm sang đích hợp lệ (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    begin_as(first, owner)
    try:
        first.scalar(MERGE, [fixture.temp_id, fixture.target_id, "Đối chiếu mã mẫu"])
        result = committed_statement(second, None, """
            update public.stations set current_student_id = $1::uuid where id = $2::uuid
        """, [fixture.temp_id, fixture.station_id])
        assert_true(isinstance(result, PgError) and result.sqlstate == "55P03",
                    f"Đường ghi trực tiếp phải báo học viên đang khóa, nhận {result!r}")
    finally:
        first.execute("commit")
    print("[PASS] Đường ghi trực tiếp thất bại nhanh khi hồ sơ nguồn đang bị khóa")


def check_under18(observer, first, second, owner: str) -> None:
    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, SET_MINOR, [fixture.class_id]), (owner, NAME_STUDENT, [fixture.target_id]))
    expect_error(result, "23514", "under18_name_forbidden")
    assert_true(observer.scalar(
        "select display_name is null from public.students where id = $1::uuid", [fixture.target_id],
    ), "lớp đã chuyển dưới 18 không được lưu tên")
    print(f"[PASS] Đổi lớp dưới 18 trước từ chối ghi tên (pg_blocking_pids={blockers})")

    fixture = make_fixture(observer, owner)
    _, result, blockers = check_overlap(observer, first, second,
        (owner, NAME_STUDENT, [fixture.target_id]), (owner, SET_MINOR, [fixture.class_id]))
    expect_error(result, "23514", "under18_name_forbidden")
    assert_true(observer.scalar(
        "select not under18 from public.classes where id = $1::uuid", [fixture.class_id],
    ), "lớp đã có tên không được chuyển dưới 18")
    print(f"[PASS] Ghi tên trước từ chối chuyển lớp dưới 18 (pg_blocking_pids={blockers})")


def run_checks(dsn: str, check: str) -> None:
    owner, org = str(uuid4()), str(uuid4())
    with (
        closing(PgClientWrapper(dsn)) as observer,
        closing(PgClientWrapper(dsn)) as first,
        closing(PgClientWrapper(dsn)) as second,
    ):
        try:
            observer.execute(
                """
                insert into auth.users (id, aud, role, email)
                values ($1, 'authenticated', 'authenticated', $1 || '@aidright.test');
                insert into public.orgs (id, name) values ($2, 'Đơn vị kiểm thử khóa Đ3B');
                insert into public.instructors (id, org_id, display_name) values ($1, $2, 'Giảng viên kiểm thử khóa Đ3B');
                """,
                [owner, org],
            )
            for mode, runner in (("open", check_open), ("merge", check_merge), ("under18", check_under18)):
                if check in ("all", mode):
                    runner(observer, first, second, owner)
        finally:
            observer.execute(
                """
                delete from public.turn_results tr using public.classes c
                where tr.class_id = c.id and c.instructor_id = $1::uuid;
                delete from private.student_identity_corrections a using public.classes c
                where a.class_id = c.id and c.instructor_id = $1::uuid;
                delete from public.consents co using public.students s, public.classes c
                where co.student_id = s.id and s.class_id = c.id and c.instructor_id = $1::uuid;
                delete from public.classes where instructor_id = $1::uuid;
                delete from auth.users where id = $1::uuid;
                delete from public.orgs where id = $2::uuid;
                """,
                [owner, org],
            )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dsn", default=os.environ.get("DATABASE_URL"))
    parser.add_argument("--check", choices=("all", "open", "merge", "under18"), default="all")
    args = parser.parse_args()
    if not args.dsn:
        parser.error("cần --dsn của PostgreSQL local cô lập hoặc DATABASE_URL")
    validate_local_dsn(args.dsn, allow_non_local=False)
    run_checks(args.dsn, args.check)


if __name__ == "__main__":
    main()
