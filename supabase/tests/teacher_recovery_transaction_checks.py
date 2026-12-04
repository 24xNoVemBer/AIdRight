#!/usr/bin/env python3
"""Teacher-approved late recovery checks on a local PostgreSQL stack."""
from __future__ import annotations

import argparse
import json
from contextlib import closing
from uuid import uuid4

from station_identity_transaction_checks import (
    MERGE,
    PROMOTE,
    check_overlap,
    committed_statement,
    expect_error,
    make_fixture,
)
from station_transaction_checks import PgClientWrapper, assert_true, validate_local_dsn

ASSESS = "select public.assess_offline_recovery($1::uuid, jsonb_build_array($2::jsonb),'Synthetic check')"
REVIEW = "select public.review_offline_recovery($1::uuid,$2::jsonb,$3::text,$4::text,$5::text,'Synthetic transaction check')"
ARCHIVE = "select public.manage_class_lifecycle($1::uuid,'archive')"


def setup(observer, owner, source="target"):
    fixture = make_fixture(observer, owner)
    observer.execute("""
        update public.class_sessions set
          status = 'da-xong', started_at = now() - interval '2 hours', ended_at = now() - interval '1 hour',
          qr_token_hash = null, qr_expires_at = null where id = $1::uuid;
        update public.stations set closed_at = now() - interval '1 hour' where id = $2::uuid;
    """, [fixture.session_id, fixture.station_id])
    claimed = observer.scalar("""
        select to_char((ended_at - interval '30 minutes') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        from public.class_sessions where id = $1::uuid
    """, [fixture.session_id])
    item = {
        "classId": fixture.class_id,
        "sessionId": fixture.session_id,
        "studentId": fixture.temp_id if source == "temp" else fixture.target_id,
        "stationId": fixture.station_id,
        "result": {"id": str(uuid4()), "module": "cpr", "level": 1, "outcome": "pass",
            "timestamp": claimed, "durationSec": 25, "steps": [], "timeline": [], "dangerErrors": [],
            "metrics": {"meanRateBpm": None, "inTargetPct": None, "longestPauseSec": None,
                        "handsOffCount": 0, "depth": "chưa đo"},
            "fps": {"avg": None}},
    }
    assessment = committed_statement(observer, owner, ASSESS, [fixture.class_id, json.dumps(item)])
    assert_true(assessment["results"][0]["can_accept"], "fixture đủ điều kiện")
    return fixture, item, assessment["results"][0]["fingerprint"]


def decision(owner, item, fingerprint, action="accept"):
    basis = "teacher_observed" if action == "accept" else "insufficient_evidence"
    return owner, REVIEW, [item["classId"], json.dumps(item), fingerprint, action, basis]


def records(observer, item):
    return observer.scalar("""
      select jsonb_build_object(
        'results', (select count(*) from public.turn_results where id=$1::uuid),
        'audits', (select count(*) from private.late_recovery_reviews where result_id=$1::uuid)
      )
    """, [item["result"]["id"]])


def run_checks(observer, first, second, owner):
    for first_action, second_action, status, rows in (
        ("accept", "accept", "accepted_late", 1),
        ("accept", "reject", "accepted_late", 1),
        ("reject", "accept", "rejected", 0),
    ):
        _, item, fingerprint = setup(observer, owner)
        winner, retry, blockers = check_overlap(observer, first, second,
            decision(owner, item, fingerprint, first_action), decision(owner, item, fingerprint, second_action))
        assert_true(winner == retry and winner["status"] == status, "cùng payload nhận quyết định bất biến")
        assert_true(records(observer, item) == {"results": rows, "audits": 1}, "một audit terminal")
        print(f"[PASS] {first_action}/{second_action}: {status}, pg_blocking_pids={blockers}")

    fixture, item, fingerprint = setup(observer, owner, "temp")
    merge = (owner, MERGE, [fixture.temp_id, fixture.target_id, "Synthetic correction"])
    _, after, blockers = check_overlap(observer, first, second, merge, decision(owner,item,fingerprint))
    expect_error(after, "22023", "review_not_eligible")
    assert_true(records(observer, item) == {"results": 0, "audits": 0}, "không ghi cho nguồn đã ghép")
    print(f"[PASS] Merge trước chặn duyệt (pg_blocking_pids={blockers})")

    fixture, item, fingerprint = setup(observer, owner, "temp")
    merge = (owner, MERGE, [fixture.temp_id,fixture.target_id,"Synthetic correction"])
    approved, after, blockers = check_overlap(observer, first, second, decision(owner,item,fingerprint), merge)
    assert_true(approved["status"] == "accepted_late" and after == "", "ghép sau duyệt thành công")
    replay = committed_statement(observer, owner, ASSESS, [fixture.class_id,json.dumps(item)])
    assert_true(replay["results"][0]["status"] == "confirmed_existing"
      and records(observer,item) == {"results": 1,"audits": 1}, "giữ UUID và provenance nguồn")
    print(f"[PASS] Duyệt trước merge bảo toàn provenance (pg_blocking_pids={blockers})")

    fixture, item, fingerprint = setup(observer, owner, "temp")
    promo = (owner, PROMOTE, [fixture.temp_id])
    _, approved, blockers = check_overlap(observer, first, second, promo, decision(owner,item,fingerprint))
    assert_true(approved["status"] == "accepted_late", "promote giữ học viên gốc")
    print(f"[PASS] Promote trước vẫn duyệt đúng UUID (pg_blocking_pids={blockers})")

    fixture, item, fingerprint = setup(observer, owner)
    archive = (owner, ARCHIVE, [fixture.class_id])
    _, after, blockers = check_overlap(observer, first, second, archive, decision(owner,item,fingerprint))
    expect_error(after, "22023", "review_not_eligible")
    assert_true(records(observer,item) == {"results": 0,"audits": 0}, "archive giữ lịch sử, không tạo lượt")
    print(f"[PASS] Archive trước chặn duyệt (pg_blocking_pids={blockers})")

    fixture, item, fingerprint = setup(observer, owner)
    archive = (owner, ARCHIVE, [fixture.class_id])
    approved, after, blockers = check_overlap(observer, first, second, decision(owner,item,fingerprint), archive)
    assert_true(approved["status"] == "accepted_late" and after["status"] == "done", "archive sau giữ lượt")
    assert_true(records(observer,item) == {"results": 1,"audits": 1}, "approval và audit còn khớp")
    print(f"[PASS] Duyệt trước archive giữ kết quả (pg_blocking_pids={blockers})")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dsn", required=True)
    args = parser.parse_args()
    validate_local_dsn(args.dsn, allow_non_local=False)
    owner, org = str(uuid4()), str(uuid4())
    with (closing(PgClientWrapper(args.dsn)) as observer,
          closing(PgClientWrapper(args.dsn)) as first,
          closing(PgClientWrapper(args.dsn)) as second):
        try:
            observer.execute("""
                insert into auth.users(id,aud,role,email)
                  values ($1,'authenticated','authenticated',$1 || '@aidright.test');
                insert into public.orgs(id,name) values ($2,'Synthetic late recovery concurrency');
                insert into public.instructors(id,org_id,display_name) values ($1,$2,'Synthetic');
            """, [owner,org])
            run_checks(observer,first,second,owner)
        finally:
            observer.execute("""
                delete from private.late_recovery_reviews a using public.classes c
                  where a.class_id=c.id and c.instructor_id=$1::uuid;
                delete from private.reconciliation_audit a using public.classes c
                  where a.class_id=c.id and c.instructor_id=$1::uuid;
                delete from public.turn_results tr using public.classes c
                  where tr.class_id=c.id and c.instructor_id=$1::uuid;
                delete from private.student_identity_corrections a using public.classes c
                  where a.class_id=c.id and c.instructor_id=$1::uuid;
                delete from public.classes where instructor_id=$1::uuid;
                delete from auth.users where id=$1::uuid;
                delete from public.orgs where id=$2::uuid;
            """, [owner,org])


if __name__ == "__main__":
    main()
