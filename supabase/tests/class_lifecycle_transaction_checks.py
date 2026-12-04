#!/usr/bin/env python3
"""Kiểm tra tranh khóa thật giữa vòng đời lớp và thao tác tạo hoạt động."""

from __future__ import annotations

import argparse
import os
from contextlib import closing
from uuid import uuid4

from station_identity_transaction_checks import check_overlap, expect_error
from station_transaction_checks import PgClientWrapper, assert_true, validate_local_dsn

LIFECYCLE = "select public.manage_class_lifecycle($1::uuid, $2)"
START = "select true from public.start_class_session($1::uuid)"
CONSENT = "select public.submit_consent($1::uuid, $2::uuid, '2026-11-28'::date)"
STATION = """
  insert into public.stations (class_session_id, number, token_hash)
  values ($1::uuid, 1, 'fixture-station-lifecycle') returning id::text
"""


def make_draft(observer: PgClientWrapper, owner: str) -> tuple[str, str, str]:
    class_id, session_id, student_id = (str(uuid4()) for _ in range(3))
    observer.execute(
        """
        insert into public.classes (id, instructor_id, name, kind)
        values ($1, $2, 'Lớp kiểm thử vòng đời', 'thi-diem-can-thiep');
        insert into public.class_sessions (id, class_id, kind) values ($3, $1, 'tap');
        insert into public.students (id, class_id, code) values ($4, $1, 'HV-01');
        """,
        [class_id, owner, session_id, student_id],
    )
    return class_id, session_id, student_id


def check_start_overlap(observer, first, second, owner: str, action: str) -> None:
    class_id, session_id, _ = make_draft(observer, owner)
    _, result, blockers = check_overlap(
        observer, first, second,
        (owner, START, [session_id]),
        (owner, LIFECYCLE, [class_id, action]),
    )
    error = "class_session_active" if action == "archive" else "class_not_draft"
    expect_error(result, "22023", error)
    assert_true(observer.scalar(
        "select status from public.class_sessions where id = $1::uuid", [session_id],
    ) == "dang-dien-ra", "buổi mở trước phải giữ nguyên sau thao tác bị từ chối")
    print(f"[PASS] Mở buổi trước → {action} bị từ chối (pg_blocking_pids={blockers})")

    class_id, session_id, _ = make_draft(observer, owner)
    _, result, blockers = check_overlap(
        observer, first, second,
        (owner, LIFECYCLE, [class_id, action]),
        (owner, START, [session_id]),
    )
    if action == "archive":
        expect_error(result, "22023", "class_archived")
        assert_true(observer.scalar(
            "select status from public.class_sessions where id = $1::uuid", [session_id],
        ) == "chua-bat-dau", "lưu trữ phải giữ lịch mà không mở buổi")
    else:
        expect_error(result, "42501", "not_owner")
        assert_true(observer.scalar(
            "select count(*) from public.class_sessions where id = $1::uuid", [session_id],
        ) == 0, "xóa lớp nháp trước phải dọn lịch")
    print(f"[PASS] {action} trước → mở buổi bị từ chối (pg_blocking_pids={blockers})")


def check_child_overlap(observer, first, second, owner: str) -> None:
    class_id, _, student_id = make_draft(observer, owner)
    _, result, blockers = check_overlap(
        observer, first, second,
        (owner, CONSENT, [class_id, student_id]),
        (owner, LIFECYCLE, [class_id, "delete_draft"]),
    )
    expect_error(result, "22023", "class_not_draft")
    assert_true(observer.scalar(
        "select count(*) from public.consents where student_id = $1::uuid", [student_id],
    ) == 1, "phiếu vừa commit phải được giữ nguyên")
    print(f"[PASS] Phiếu commit trước chặn xóa nháp (pg_blocking_pids={blockers})")

    class_id, session_id, _ = make_draft(observer, owner)
    station_id, result, blockers = check_overlap(
        observer, first, second,
        (None, STATION, [session_id]),
        (owner, LIFECYCLE, [class_id, "delete_draft"]),
    )
    expect_error(result, "22023", "class_not_draft")
    assert_true(observer.scalar(
        "select count(*) from public.stations where id = $1::uuid", [station_id],
    ) == 1, "trạm vừa commit phải được giữ nguyên")
    print(f"[PASS] Ghi trạm commit trước chặn xóa nháp (pg_blocking_pids={blockers})")


def run_checks(dsn: str) -> None:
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
                insert into public.orgs (id, name) values ($2, 'Đơn vị kiểm thử vòng đời');
                insert into public.instructors (id, org_id, display_name)
                values ($1, $2, 'Giảng viên kiểm thử');
                """,
                [owner, org],
            )
            check_start_overlap(observer, first, second, owner, "archive")
            check_start_overlap(observer, first, second, owner, "delete_draft")
            check_child_overlap(observer, first, second, owner)
        finally:
            observer.execute(
                """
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
    args = parser.parse_args()
    if not args.dsn:
        parser.error("cần --dsn của PostgreSQL local cô lập hoặc DATABASE_URL")
    validate_local_dsn(args.dsn, allow_non_local=False)
    run_checks(args.dsn)


if __name__ == "__main__":
    main()
