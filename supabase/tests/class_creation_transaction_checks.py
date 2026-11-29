#!/usr/bin/env python3
"""Kiểm thử tranh chấp khóa của create_class_atomic trên PostgreSQL local."""

from __future__ import annotations

import argparse
import json
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing

from station_transaction_checks import (
    PgClientWrapper,
    PgError,
    assert_true,
    set_authenticated_role,
    validate_local_dsn,
    wait_for_blocking_pid,
)


def create_class(conn: PgClientWrapper, name: str, request_id: str) -> dict:
    return conn.scalar(
        "select public.create_class_atomic($1::jsonb, $2::jsonb, $3::jsonb, $4::uuid)",
        [json.dumps({"name": name}), '[{"code":"HV-01"}]', '[{"kind":"tap"}]', request_id],
    )


def commit_create(conn: PgClientWrapper, instructor_id: str, name: str, request_id: str) -> dict:
    conn.execute("begin isolation level read committed")
    try:
        set_authenticated_role(conn, instructor_id)
        created = create_class(conn, name, request_id)
        conn.execute("commit")
        return created
    except Exception:
        conn.execute("rollback")
        raise


def check_overlap(
    observer: PgClientWrapper,
    first: PgClientWrapper,
    second: PgClientWrapper,
    instructor_id: str,
    label: str,
    first_outcome: str,
    same_payload: bool,
) -> None:
    request_id = str(uuid.uuid4())
    first_name = f"Đ3A tranh chấp {request_id} A"
    second_name = first_name if same_payload else f"Đ3A tranh chấp {request_id} B"

    first.execute("begin isolation level read committed")
    try:
        set_authenticated_role(first, instructor_id)
        first_result = create_class(first, first_name, request_id)
        with ThreadPoolExecutor(max_workers=1) as worker:
            contender = worker.submit(commit_create, second, instructor_id, second_name, request_id)
            try:
                blockers = wait_for_blocking_pid(observer, second.backend_pid, first.backend_pid)
            except Exception:
                first.execute("rollback")
                raise
            first.execute(first_outcome)

            if first_outcome == "commit" and not same_payload:
                try:
                    contender.result(timeout=10)
                except PgError as error:
                    assert_true(
                        error.sqlstate == "23505" and "class_creation_request_conflict" in error.message,
                        f"Lỗi xung đột không đúng kỳ vọng: {error}",
                    )
                else:
                    raise AssertionError("cùng mã với payload khác phải trả xung đột")
                expected_id = first_result["class"]["id"]
            else:
                second_result = contender.result(timeout=10)
                expected_id = second_result["class"]["id"]
                if first_outcome == "commit":
                    assert_true(second_result == first_result, "retry phải trả đúng lớp đã commit")
                else:
                    assert_true(
                        expected_id != first_result["class"]["id"],
                        "lớp đã rollback không được trả lại cho yêu cầu chờ",
                    )
    except Exception:
        first.execute("rollback")
        raise

    classes = observer.query(
        "select id::text from public.classes where instructor_id = $1::uuid and name in ($2, $3)",
        [instructor_id, first_name, second_name],
    )
    assert_true(classes == [(expected_id,)], "phải có đúng một lớp đã commit")
    counts = observer.query(
        """
        select (select count(*) from public.students where class_id = $1::uuid),
               (select count(*) from public.class_sessions where class_id = $1::uuid),
               (select count(*) from private.class_creation_requests
                where instructor_id = $2::uuid and request_id = $3::uuid and class_id = $1::uuid)
        """,
        [expected_id, instructor_id, request_id],
    )
    assert_true(counts == [(1, 1, 1)], "phải lưu đúng một roster, lịch và bản ghi chống trùng")
    print(f"[PASS] {label} (pg_blocking_pids={blockers})")


def run_checks(dsn: str) -> None:
    instructor_id = str(uuid.uuid4())
    org_id = str(uuid.uuid4())
    with (
        closing(PgClientWrapper(dsn)) as observer,
        closing(PgClientWrapper(dsn)) as first,
        closing(PgClientWrapper(dsn)) as second,
    ):
        try:
            observer.execute(
                """
                insert into auth.users (id, aud, role, email)
                values ($1::uuid, 'authenticated', 'authenticated', $1 || '@aidright.test')
                """,
                [instructor_id],
            )
            observer.execute(
                "insert into public.orgs (id, name) values ($1::uuid, 'Đơn vị kiểm thử khóa Đ3A')",
                [org_id],
            )
            observer.execute(
                """
                insert into public.instructors (id, org_id, display_name)
                values ($1::uuid, $2::uuid, 'Giảng viên kiểm thử khóa Đ3A')
                """,
                [instructor_id, org_id],
            )
            for label, first_outcome, same_payload in (
                ("Hai yêu cầu giống nhau chỉ tạo một lớp", "commit", True),
                ("Yêu cầu chờ với payload khác nhận xung đột", "commit", False),
                ("Rollback nhường mã cho yêu cầu chờ", "rollback", False),
            ):
                check_overlap(observer, first, second, instructor_id, label, first_outcome, same_payload)
        finally:
            observer.execute("delete from public.classes where instructor_id = $1::uuid", [instructor_id])
            observer.execute("delete from auth.users where id = $1::uuid", [instructor_id])
            observer.execute("delete from public.orgs where id = $1::uuid", [org_id])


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
