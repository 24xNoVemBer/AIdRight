#!/usr/bin/env python3
"""
Kiểm thử tranh chấp khóa 2 kết nối PostgreSQL 17 cho AIdRight (Đ2A & Đ2B).

Xác minh thực tế bằng `pg_blocking_pids(pid)`:
- Mặc định (Đ2A):
  1. Quyền EXECUTE của `public.record_station_result` (chỉ `service_role`).
  2. `end_class_session` giữ `FOR UPDATE` trước -> `record_station_result` chờ khóa rồi ném `station_closed`.
  3. `record_station_result` giữ `FOR SHARE` trước -> `end_class_session` chờ khóa rồi đóng buổi sau khi kết quả đã commit.
- `--test-consent` (bí danh `--audit-consent`, Đ2B):
  1. `authenticated` bị thu hồi quyền ghi trực tiếp (`INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`) trên `public.consents`.
  2. `withdraw_consent` giữ `FOR UPDATE` trên `students` trước -> `record_station_result` chờ khóa rồi ghi `include_in_research = false`.
  3. `record_station_result` giữ `FOR SHARE` trên `students` trước -> `withdraw_consent` chờ khóa rồi rút đồng ý; `export_research_rows` trả 0 dòng ở cả hai thứ tự.
  4. `submit_consent` (D8 RPC): từ chối `not_owner` (42501), lớp `under18 = true` điền cả `school_on` & `parent_on`, cấp lại đồng ý không bật ngược cờ lượt lịch sử.

Không cần cài đặt thêm pip package: tự động dùng `psycopg`/`psycopg2` nếu có,
nếu không sẽ fallback sang client PostgreSQL wire protocol v3 viết bằng thư viện chuẩn Python 3.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import socket
import struct
import sys
import threading
import time
import urllib.parse
import uuid
from typing import Any, List, Optional, Sequence, Tuple

DEFAULT_DSN = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1"}

# UUID cố định riêng biệt cho bộ kiểm thử này để dọn sạch an toàn
PREFIX = "eeeeeeee-eeee-4eee-8eee-"
ORG_A = f"{PREFIX}000000000001"
ORG_B = f"{PREFIX}000000000002"
GV_A = f"{PREFIX}000000000011"
GV_B = f"{PREFIX}000000000012"
CLS_ADULT = f"{PREFIX}000000000101"
CLS_U18 = f"{PREFIX}000000000102"
STU_A1 = f"{PREFIX}000000000201"
STU_A2 = f"{PREFIX}000000000202"
STU_U18 = f"{PREFIX}000000000211"
SESS_D2A_1 = f"{PREFIX}000000000301"
SESS_D2A_2 = f"{PREFIX}000000000302"
SESS_D2B_1 = f"{PREFIX}000000000303"
SESS_D2B_2 = f"{PREFIX}000000000304"
ST_D2A_1 = f"{PREFIX}000000000401"
ST_D2A_2 = f"{PREFIX}000000000402"
ST_D2B_1 = f"{PREFIX}000000000403"
ST_D2B_2 = f"{PREFIX}000000000404"


class PgError(RuntimeError):
    """Lỗi trả về từ máy chủ PostgreSQL kèm SQLSTATE."""

    def __init__(self, message: str, sqlstate: str = "") -> None:
        super().__init__(f"[{sqlstate}] {message}" if sqlstate else message)
        self.message = message
        self.sqlstate = sqlstate


def _quote_literal(val: Any) -> str:
    if val is None:
        return "NULL"
    if isinstance(val, bool):
        return "true" if val else "false"
    if isinstance(val, (int, float)):
        return str(val)
    text = str(val).replace("'", "''")
    return f"'{text}'"


_PLACEHOLDER_RE = re.compile(r"\$(\d+)\b")


def _format_sql(sql: str, params: Optional[Sequence[Any]] = None) -> str:
    if not params:
        return sql

    def _replace(match: re.Match[str]) -> str:
        idx = int(match.group(1)) - 1
        if idx < 0 or idx >= len(params):
            raise IndexError(f"Thiếu tham số SQL cho ${idx + 1}")
        return _quote_literal(params[idx])

    return _PLACEHOLDER_RE.sub(_replace, sql)


class PurePythonPgConnection:
    """
    Client PostgreSQL v3 tối giản bằng thư viện chuẩn Python 3.
    Hỗ trợ AuthenticationOk, CleartextPassword, MD5Password, và SCRAM-SHA-256.
    """

    def __init__(self, dsn: str, timeout: float = 15.0) -> None:
        parsed = urllib.parse.urlparse(dsn)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 5432
        user = urllib.parse.unquote(parsed.username or "postgres")
        password = urllib.parse.unquote(parsed.password or "postgres")
        database = (parsed.path or "/postgres").lstrip("/") or "postgres"

        self.sock = socket.create_connection((host, port), timeout=timeout)
        self.sock.settimeout(timeout)
        self.backend_pid: int = 0
        self._startup(user=user, password=password, database=database)

    def _recv_exact(self, n: int) -> bytes:
        chunks = []
        remaining = n
        while remaining > 0:
            data = self.sock.recv(remaining)
            if not data:
                raise ConnectionError("Kết nối PostgreSQL bị đóng đột ngột.")
            chunks.append(data)
            remaining -= len(data)
        return b"".join(chunks)

    def _read_msg(self) -> Tuple[str, bytes]:
        header = self._recv_exact(5)
        msg_type = chr(header[0])
        length = struct.unpack("!I", header[1:5])[0]
        payload = self._recv_exact(length - 4) if length > 4 else b""
        return msg_type, payload

    def _send_msg(self, msg_type: Optional[str], payload: bytes) -> None:
        length = len(payload) + 4
        if msg_type is None:
            packet = struct.pack("!I", length) + payload
        else:
            packet = msg_type.encode("ascii") + struct.pack("!I", length) + payload
        self.sock.sendall(packet)

    @staticmethod
    def _parse_error_payload(payload: bytes) -> Tuple[str, str]:
        fields = {}
        for part in payload.split(b"\x00"):
            if part:
                fields[chr(part[0])] = part[1:].decode("utf-8", errors="replace")
        return fields.get("M", "PostgreSQL error"), fields.get("C", "")

    def _handle_scram_sha256(self, password: str) -> None:
        nonce = base64.b64encode(secrets.token_bytes(18)).decode("ascii")
        client_first_bare = f"n=,r={nonce}"
        client_first_msg = f"n,,{client_first_bare}".encode("utf-8")
        mech = b"SCRAM-SHA-256\x00"
        body = mech + struct.pack("!I", len(client_first_msg)) + client_first_msg
        self._send_msg("p", body)

        msg_type, payload = self._read_msg()
        if msg_type == "E":
            msg, code = self._parse_error_payload(payload)
            raise PgError(msg, code)
        if msg_type != "R" or struct.unpack("!I", payload[:4])[0] != 11:
            raise PgError("Phản hồi SASLContinue không hợp lệ từ PostgreSQL.")

        server_first = payload[4:].decode("utf-8")
        kv = dict(item.split("=", 1) for item in server_first.split(",") if "=" in item)
        server_nonce = kv["r"]
        if not server_nonce.startswith(nonce):
            raise PgError("Server nonce SCRAM-SHA-256 không hợp lệ.")
        salt = base64.b64decode(kv["s"])
        iterations = int(kv["i"])

        salted_pw = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
        client_key = hmac.new(salted_pw, b"Client Key", hashlib.sha256).digest()
        stored_key = hashlib.sha256(client_key).digest()

        channel_binding = base64.b64encode(b"n,,").decode("ascii")
        client_final_no_proof = f"c={channel_binding},r={server_nonce}"
        auth_message = f"{client_first_bare},{server_first},{client_final_no_proof}".encode("utf-8")
        client_sig = hmac.new(stored_key, auth_message, hashlib.sha256).digest()
        client_proof = bytes(a ^ b for a, b in zip(client_key, client_sig))
        proof_b64 = base64.b64encode(client_proof).decode("ascii")

        client_final = f"{client_final_no_proof},p={proof_b64}".encode("utf-8")
        self._send_msg("p", client_final)

        msg_type, payload = self._read_msg()
        if msg_type == "E":
            msg, code = self._parse_error_payload(payload)
            raise PgError(msg, code)
        if msg_type != "R" or struct.unpack("!I", payload[:4])[0] != 12:
            raise PgError("Phản hồi SASLFinal không hợp lệ từ PostgreSQL.")

    def _startup(self, user: str, password: str, database: str) -> None:
        params = (
            b"user\x00"
            + user.encode("utf-8")
            + b"\x00database\x00"
            + database.encode("utf-8")
            + b"\x00client_encoding\x00UTF8\x00\x00"
        )
        startup_payload = struct.pack("!I", 196608) + params
        self._send_msg(None, startup_payload)

        while True:
            msg_type, payload = self._read_msg()
            if msg_type == "R":
                auth_code = struct.unpack("!I", payload[:4])[0]
                if auth_code == 0:
                    continue
                if auth_code == 3:
                    self._send_msg("p", password.encode("utf-8") + b"\x00")
                elif auth_code == 5:
                    salt = payload[4:8]
                    inner = hashlib.md5((password + user).encode("utf-8")).hexdigest().encode("ascii")
                    digest = "md5" + hashlib.md5(inner + salt).hexdigest()
                    self._send_msg("p", digest.encode("ascii") + b"\x00")
                elif auth_code == 10:
                    if b"SCRAM-SHA-256" not in payload[4:]:
                        raise PgError("Máy chủ yêu cầu cơ chế SASL không được hỗ trợ.")
                    self._handle_scram_sha256(password)
                else:
                    raise PgError(f"Cơ chế xác thực PostgreSQL chưa hỗ trợ: {auth_code}")
            elif msg_type == "K":
                self.backend_pid = struct.unpack("!I", payload[:4])[0]
            elif msg_type == "E":
                msg, code = self._parse_error_payload(payload)
                raise PgError(msg, code)
            elif msg_type == "Z":
                return

    def query(self, sql: str, params: Optional[Sequence[Any]] = None) -> List[Tuple[Any, ...]]:
        stmt = _format_sql(sql, params)
        self._send_msg("Q", stmt.encode("utf-8") + b"\x00")

        rows: List[Tuple[Any, ...]] = []
        col_oids: List[int] = []
        pending_error: Optional[PgError] = None

        while True:
            msg_type, payload = self._read_msg()
            if msg_type == "T":
                col_count = struct.unpack("!H", payload[:2])[0]
                col_oids = []
                pos = 2
                for _ in range(col_count):
                    end = payload.index(b"\x00", pos)
                    pos = end + 1
                    _table_oid, _attnum, type_oid = struct.unpack("!IHI", payload[pos : pos + 10])
                    col_oids.append(type_oid)
                    pos += 18
            elif msg_type == "D":
                col_count = struct.unpack("!H", payload[:2])[0]
                pos = 2
                values: List[Any] = []
                for idx in range(col_count):
                    length = struct.unpack("!i", payload[pos : pos + 4])[0]
                    pos += 4
                    if length == -1:
                        values.append(None)
                    else:
                        raw = payload[pos : pos + length].decode("utf-8")
                        pos += length
                        oid = col_oids[idx] if idx < len(col_oids) else 0
                        values.append(self._convert_value(raw, oid))
                rows.append(tuple(values))
            elif msg_type == "E":
                msg, code = self._parse_error_payload(payload)
                pending_error = PgError(msg, code)
            elif msg_type == "Z":
                if pending_error is not None:
                    raise pending_error
                return rows

    @staticmethod
    def _convert_value(raw: str, oid: int) -> Any:
        if oid == 16:  # bool
            return raw == "t"
        if oid in (20, 21, 23):  # int8, int2, int4
            return int(raw)
        if oid in (114, 3802):  # json, jsonb
            return json.loads(raw)
        if oid == 1007:  # int4[]
            inner = raw.strip("{}")
            if not inner:
                return []
            return [int(x) for x in inner.split(",")]
        return raw

    def close(self) -> None:
        try:
            self._send_msg("X", b"")
        except OSError:
            pass
        finally:
            try:
                self.sock.close()
            except OSError:
                pass


class PgClientWrapper:
    """Giao diện thống nhất dùng psycopg / psycopg2 (nếu có) hoặc PurePythonPgConnection."""

    def __init__(self, dsn: str, timeout: float = 15.0) -> None:
        self.driver = "pure-python-pgv3"
        self._conn: Any = None
        self.backend_pid: int = 0

        try:
            import psycopg  # type: ignore

            conn = psycopg.connect(dsn, autocommit=True, connect_timeout=int(timeout))
            self._conn = conn
            self.driver = "psycopg"
            self.backend_pid = int(self.scalar("select pg_backend_pid()"))
            return
        except ImportError:
            pass

        try:
            import psycopg2  # type: ignore

            conn = psycopg2.connect(dsn, connect_timeout=int(timeout))
            conn.autocommit = True
            self._conn = conn
            self.driver = "psycopg2"
            self.backend_pid = int(self.scalar("select pg_backend_pid()"))
            return
        except ImportError:
            pass

        conn = PurePythonPgConnection(dsn, timeout=timeout)
        self._conn = conn
        self.backend_pid = conn.backend_pid or int(self.scalar("select pg_backend_pid()"))

    def query(self, sql: str, params: Optional[Sequence[Any]] = None) -> List[Tuple[Any, ...]]:
        if self.driver == "pure-python-pgv3":
            return self._conn.query(sql, params)
        stmt = _format_sql(sql, params)
        try:
            with self._conn.cursor() as cur:
                cur.execute(stmt)
                if cur.description is None:
                    return []
                return list(cur.fetchall())
        except Exception as exc:  # pragma: no cover - chỉ chạy khi có driver ngoài
            sqlstate = getattr(exc, "sqlstate", None) or getattr(exc, "pgcode", "") or ""
            raise PgError(str(exc).strip(), sqlstate) from exc

    def scalar(self, sql: str, params: Optional[Sequence[Any]] = None) -> Any:
        rows = self.query(sql, params)
        if not rows:
            return None
        return rows[0][0]

    def execute(self, sql: str, params: Optional[Sequence[Any]] = None) -> None:
        self.query(sql, params)

    def close(self) -> None:
        if self._conn is not None:
            self._conn.close()


def assert_true(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(msg)


def wait_for_blocking_pid(
    observer: PgClientWrapper,
    blocked_pid: int,
    expected_blocker_pid: int,
    timeout_sec: float = 5.0,
) -> List[int]:
    deadline = time.monotonic() + timeout_sec
    last_blockers: List[int] = []
    while time.monotonic() < deadline:
        blockers = observer.scalar("select pg_blocking_pids($1)", [blocked_pid]) or []
        last_blockers = [int(x) for x in blockers]
        if expected_blocker_pid in last_blockers:
            return last_blockers
        time.sleep(0.05)
    raise AssertionError(
        f"Timeout chờ PID {blocked_pid} bị chặn bởi PID {expected_blocker_pid} "
        f"(pg_blocking_pids gần nhất: {last_blockers})"
    )


def set_authenticated_role(conn: PgClientWrapper, user_id: str) -> None:
    claims = json.dumps({"sub": user_id, "role": "authenticated"})
    conn.execute("select set_config('request.jwt.claims', $1, true)", [claims])
    conn.execute("select set_config('request.jwt.claim.sub', $1, true)", [user_id])
    conn.execute("select set_config('request.jwt.claim.role', 'authenticated', true)")
    conn.execute("set local role authenticated")


def cleanup_fixtures(conn: PgClientWrapper) -> None:
    conn.execute(
        """
        delete from public.turn_results where class_session_id in ($1, $2, $3, $4);
        delete from public.stations where id in ($5, $6, $7, $8);
        delete from public.class_sessions where id in ($1, $2, $3, $4);
        delete from public.consents where student_id in ($9, $10, $11);
        delete from public.students where id in ($9, $10, $11);
        delete from public.classes where id in ($12, $13);
        delete from public.instructors where id in ($14, $15);
        delete from public.orgs where id in ($16, $17);
        delete from auth.users where id in ($14, $15);
        """,
        [
            SESS_D2A_1,
            SESS_D2A_2,
            SESS_D2B_1,
            SESS_D2B_2,
            ST_D2A_1,
            ST_D2A_2,
            ST_D2B_1,
            ST_D2B_2,
            STU_A1,
            STU_A2,
            STU_U18,
            CLS_ADULT,
            CLS_U18,
            GV_A,
            GV_B,
            ORG_A,
            ORG_B,
        ],
    )


def seed_fixtures(conn: PgClientWrapper) -> None:
    cleanup_fixtures(conn)
    conn.execute(
        f"""
        insert into auth.users (
          instance_id, id, aud, role, email, encrypted_password,
          email_confirmed_at, confirmation_token, recovery_token,
          email_change_token_new, email_change, raw_app_meta_data,
          raw_user_meta_data, created_at, updated_at
        ) values
          (
            '00000000-0000-0000-0000-000000000000', '{GV_A}', 'authenticated', 'authenticated',
            'tx-check-gv-a@aidright.test', extensions.crypt('tx-pass-a', extensions.gen_salt('bf')),
            now(), '', '', '', '', '{{"provider":"email","providers":["email"]}}'::jsonb,
            '{{"display_name":"GV Tx A"}}'::jsonb, now(), now()
          ),
          (
            '00000000-0000-0000-0000-000000000000', '{GV_B}', 'authenticated', 'authenticated',
            'tx-check-gv-b@aidright.test', extensions.crypt('tx-pass-b', extensions.gen_salt('bf')),
            now(), '', '', '', '', '{{"provider":"email","providers":["email"]}}'::jsonb,
            '{{"display_name":"GV Tx B"}}'::jsonb, now(), now()
          );

        insert into public.orgs (id, name) values
          ('{ORG_A}', 'Đơn vị Tx A'),
          ('{ORG_B}', 'Đơn vị Tx B');

        insert into public.instructors (id, org_id, display_name) values
          ('{GV_A}', '{ORG_A}', 'GV Tx A'),
          ('{GV_B}', '{ORG_B}', 'GV Tx B');

        insert into public.classes (
          id, instructor_id, name, kind, under18, status,
          assigned_module, assigned_level, assigned_prop, station_count
        ) values
          ('{CLS_ADULT}', '{GV_A}', 'TX-CTĐ-01', 'thi-diem-can-thiep', false, 'open', 'cpr', 2, 'bup-be', 4),
          ('{CLS_U18}',   '{GV_A}', 'TX-THPT-01', 'thi-diem-can-thiep', true, 'open', 'cpr', 2, 'bup-be', 4);

        insert into public.students (id, class_id, code, display_name, is_temp) values
          ('{STU_A1}',  '{CLS_ADULT}', 'HV-01', 'Nguyễn An', false),
          ('{STU_A2}',  '{CLS_ADULT}', 'HV-02', 'Trần Bình', false),
          ('{STU_U18}', '{CLS_U18}',   'HS-01', null,        false);

        insert into public.consents (student_id, adult_on, school_on, parent_on, withdrawn_at) values
          ('{STU_A1}', '2027-03-08', null, null, null),
          ('{STU_A2}', '2027-03-08', null, null, null);

        insert into public.class_sessions (id, class_id, kind, scheduled_on, status, started_at) values
          ('{SESS_D2A_1}', '{CLS_ADULT}', 'tap', '2027-03-10', 'chua-bat-dau', null),
          ('{SESS_D2A_2}', '{CLS_ADULT}', 'tap', '2027-03-10', 'chua-bat-dau', null),
          ('{SESS_D2B_1}', '{CLS_ADULT}', 'kiem-tra-sau', '2027-03-11', 'chua-bat-dau', null),
          ('{SESS_D2B_2}', '{CLS_ADULT}', 'kiem-tra-sau', '2027-03-11', 'chua-bat-dau', null);

        insert into public.stations (id, class_session_id, number, token_hash, last_seen_at) values
          ('{ST_D2A_1}', '{SESS_D2A_1}', 1, 'tx_hash_d2a_1', now()),
          ('{ST_D2A_2}', '{SESS_D2A_2}', 1, 'tx_hash_d2a_2', now()),
          ('{ST_D2B_1}', '{SESS_D2B_1}', 1, 'tx_hash_d2b_1', now()),
          ('{ST_D2B_2}', '{SESS_D2B_2}', 1, 'tx_hash_d2b_2', now());
        """
    )


def call_record_station_result_sql(
    result_id: str,
    session_id: str,
    station_id: str,
    student_id: str,
) -> str:
    payload = json.dumps(
        {
            "id": result_id,
            "module": "cpr",
            "variant": "duoi-nuoc",
            "level": 2,
            "outcome": "pass",
            "durationSec": 120,
            "metrics": {"handsOffCount": 0, "depth": "chưa đo"},
        }
    )
    return (
        "select public.record_station_result("
        f"'{result_id}'::uuid, "
        f"'{session_id}'::uuid, "
        f"'{station_id}'::uuid, "
        f"'{student_id}'::uuid, "
        "'cpr'::text, "
        "2::smallint, "
        "'pass'::text, "
        "now(), "
        f"{_quote_literal(payload)}::jsonb, true)"
    )


def activate_single_session(conn: PgClientWrapper, session_id: str) -> None:
    """Chỉ bật đúng 1 buổi dang-dien-ra cho lớp (tuân thủ class_sessions_one_live_per_class_idx)."""
    conn.execute(
        "update public.class_sessions set status = 'da-xong', ended_at = coalesce(ended_at, now()) "
        "where class_id = $1::uuid and status = 'dang-dien-ra' and id <> $2::uuid",
        [CLS_ADULT, session_id],
    )
    conn.execute(
        "update public.class_sessions set status = 'dang-dien-ra', started_at = coalesce(started_at, now()), ended_at = null "
        "where id = $1::uuid",
        [session_id],
    )


def run_d2a_checks(dsn: str) -> None:
    print("== Chạy kiểm thử Đ2A (Atomic Station Result Recording & Lock Contention) ==")
    obs = PgClientWrapper(dsn)
    c1 = PgClientWrapper(dsn)
    c2 = PgClientWrapper(dsn)
    try:
        seed_fixtures(obs)

        # 1. Kiểm tra phân quyền EXECUTE của record_station_result (chữ ký Đ2B 9 tham số)
        sig = "public.record_station_result(uuid, uuid, uuid, uuid, text, smallint, text, timestamptz, jsonb)"
        assert_true(
            not obs.scalar("select has_function_privilege('anon', $1, 'EXECUTE')", [sig]),
            "anon không được có quyền EXECUTE record_station_result",
        )
        assert_true(
            not obs.scalar("select has_function_privilege('authenticated', $1, 'EXECUTE')", [sig]),
            "authenticated không được có quyền EXECUTE record_station_result",
        )
        assert_true(
            bool(obs.scalar("select has_function_privilege('service_role', $1, 'EXECUTE')", [sig])),
            "service_role phải có quyền EXECUTE record_station_result",
        )
        print("  [PASS] Phân quyền EXECUTE record_station_result chỉ cấp cho service_role")

        # 2. Kịch bản A1: end_class_session giữ FOR UPDATE trước -> record_station_result chờ rồi ném station_closed
        activate_single_session(obs, SESS_D2A_1)
        res_a1 = str(uuid.uuid4())
        c1.execute("begin")
        set_authenticated_role(c1, GV_A)
        c1.execute("select public.end_class_session($1::uuid)", [SESS_D2A_1])

        outcome_c2: dict[str, Any] = {}

        def worker_record_a1() -> None:
            try:
                c2.execute("begin")
                c2.execute("set local role service_role")
                outcome_c2["res"] = c2.scalar(
                    call_record_station_result_sql(res_a1, SESS_D2A_1, ST_D2A_1, STU_A1)
                )
                c2.execute("commit")
            except Exception as exc:
                outcome_c2["err"] = exc
                try:
                    c2.execute("rollback")
                except Exception:
                    pass

        t = threading.Thread(target=worker_record_a1, daemon=True)
        t.start()
        blockers = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t.join(timeout=10)

        err = outcome_c2.get("err")
        assert_true(isinstance(err, PgError), f"Kỳ vọng PgError station_closed nhưng nhận: {outcome_c2}")
        assert_true("station_closed" in str(err), f"Thông điệp lỗi phải chứa station_closed: {err}")
        cnt_a1 = obs.scalar("select count(*) from public.turn_results where id = $1::uuid", [res_a1])
        assert_true(cnt_a1 == 0, f"Kỳ vọng 0 dòng turn_results khi đóng buổi trước, nhận {cnt_a1}")
        print(f"  [PASS] Đ2A-A1: end_class_session chặn record_station_result (pg_blocking_pids={blockers}) -> station_closed, 0 dòng mới")

        # 3. Kịch bản A2: record_station_result giữ FOR SHARE trước -> end_class_session chờ rồi mới đóng buổi
        activate_single_session(obs, SESS_D2A_2)
        res_a2 = str(uuid.uuid4())
        c1.execute("begin")
        c1.execute("set local role service_role")
        rec_a2 = c1.scalar(call_record_station_result_sql(res_a2, SESS_D2A_2, ST_D2A_2, STU_A1))
        assert_true(isinstance(rec_a2, dict) and rec_a2.get("duplicate") is False, f"Kết quả ghi A2 không hợp lệ: {rec_a2}")

        outcome_end: dict[str, Any] = {}

        def worker_end_a2() -> None:
            try:
                c2.execute("begin")
                set_authenticated_role(c2, GV_A)
                c2.execute("select public.end_class_session($1::uuid)", [SESS_D2A_2])
                c2.execute("commit")
                outcome_end["ok"] = True
            except Exception as exc:
                outcome_end["err"] = exc
                try:
                    c2.execute("rollback")
                except Exception:
                    pass

        t2 = threading.Thread(target=worker_end_a2, daemon=True)
        t2.start()
        blockers2 = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t2.join(timeout=10)

        assert_true(outcome_end.get("ok") is True, f"end_class_session phải commit sau khi ghi xong: {outcome_end}")
        cnt_a2 = obs.scalar("select count(*) from public.turn_results where id = $1::uuid", [res_a2])
        status_a2 = obs.scalar("select status from public.class_sessions where id = $1::uuid", [SESS_D2A_2])
        assert_true(cnt_a2 == 1 and status_a2 == "da-xong", f"Trạng thái A2 sai: cnt={cnt_a2}, status={status_a2}")
        print(f"  [PASS] Đ2A-A2: record_station_result chặn end_class_session (pg_blocking_pids={blockers2}) -> 1 dòng đã lưu & buổi chuyển da-xong")
    finally:
        try:
            cleanup_fixtures(obs)
        finally:
            c1.close()
            c2.close()
            obs.close()


def run_d2b_consent_checks(dsn: str) -> None:
    print("== Chạy kiểm thử Đ2B (Consent Transaction Locking & submit_consent D8 RPC) ==")
    obs = PgClientWrapper(dsn)
    c1 = PgClientWrapper(dsn)
    c2 = PgClientWrapper(dsn)
    try:
        seed_fixtures(obs)

        # 1. Xác nhận authenticated bị thu hồi quyền ghi trực tiếp trên public.consents
        for priv in ("INSERT", "UPDATE", "DELETE", "TRUNCATE"):
            has_priv = obs.scalar(
                "select has_table_privilege('authenticated', 'public.consents', $1)",
                [priv],
            )
            assert_true(not has_priv, f"authenticated không được có quyền {priv} trực tiếp trên public.consents")
        print("  [PASS] Thu hồi hoàn toàn INSERT/UPDATE/DELETE/TRUNCATE trực tiếp trên public.consents")

        # 2. Kịch bản B1: withdraw_consent giữ FOR UPDATE trên students trước -> record_station_result chờ rồi ghi include_in_research = false
        activate_single_session(obs, SESS_D2B_1)
        res_b1 = str(uuid.uuid4())
        c1.execute("begin")
        set_authenticated_role(c1, GV_A)
        c1.execute("select public.withdraw_consent($1::uuid)", [STU_A1])

        outcome_rec_b1: dict[str, Any] = {}

        def worker_record_b1() -> None:
            try:
                c2.execute("begin")
                c2.execute("set local role service_role")
                outcome_rec_b1["res"] = c2.scalar(
                    call_record_station_result_sql(res_b1, SESS_D2B_1, ST_D2B_1, STU_A1)
                )
                c2.execute("commit")
            except Exception as exc:
                outcome_rec_b1["err"] = exc
                try:
                    c2.execute("rollback")
                except Exception:
                    pass

        t1 = threading.Thread(target=worker_record_b1, daemon=True)
        t1.start()
        blockers_b1 = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t1.join(timeout=10)

        rec_b1 = outcome_rec_b1.get("res")
        assert_true(
            isinstance(rec_b1, dict) and rec_b1.get("include_in_research") is False,
            f"Sau khi withdraw_consent commit trước, include_in_research phải là false: {outcome_rec_b1}",
        )
        inc_b1 = obs.scalar("select include_in_research from public.turn_results where id = $1::uuid", [res_b1])
        assert_true(inc_b1 is False, f"Giá trị trong DB phải là false, nhận {inc_b1}")
        print(f"  [PASS] Đ2B-B1: withdraw_consent chặn record_station_result (pg_blocking_pids={blockers_b1}) -> ghi include_in_research=false")

        # 3. Kịch bản B2: kết quả đến trước, sau đó rút quyền nghiên cứu và bảo toàn bản ghi tập.
        activate_single_session(obs, SESS_D2B_2)
        res_b2 = str(uuid.uuid4())
        c1.execute("begin")
        c1.execute("set local role service_role")
        rec_b2 = c1.scalar(call_record_station_result_sql(res_b2, SESS_D2B_2, ST_D2B_2, STU_A2))
        assert_true(
            isinstance(rec_b2, dict) and rec_b2.get("include_in_research") is False,
            f"Lượt mới có marker chưa xác minh phải dùng cho luyện tập: {rec_b2}",
        )
        # Chỉ dựng fixture tổng hợp để thử rút consent trên lượt đã mang cờ cũ.
        c1.execute("update public.turn_results set include_in_research = true where id = $1::uuid", [res_b2])

        outcome_withdraw_b2: dict[str, Any] = {}

        def worker_withdraw_b2() -> None:
            try:
                c2.execute("begin")
                set_authenticated_role(c2, GV_A)
                c2.execute("select public.withdraw_consent($1::uuid)", [STU_A2])
                c2.execute("commit")
                outcome_withdraw_b2["ok"] = True
            except Exception as exc:
                outcome_withdraw_b2["err"] = exc
                try:
                    c2.execute("rollback")
                except Exception:
                    pass

        t2 = threading.Thread(target=worker_withdraw_b2, daemon=True)
        t2.start()
        blockers_b2 = wait_for_blocking_pid(obs, c2.backend_pid, c1.backend_pid)
        c1.execute("commit")
        t2.join(timeout=10)

        assert_true(outcome_withdraw_b2.get("ok") is True, f"withdraw_consent B2 thất bại: {outcome_withdraw_b2}")
        retained_b2 = obs.query(
            "select id::text, student_id::text, class_session_id::text, include_in_research from public.turn_results where id = $1::uuid",
            [res_b2],
        )
        assert_true(
            retained_b2 == [(res_b2, STU_A2, SESS_D2B_2, False)],
            f"Bản ghi tập phải giữ UUID, học viên và buổi học sau khi rút: {retained_b2}",
        )
        remaining_b2 = obs.scalar(
            "select count(*) from public.turn_results where student_id = $1::uuid and include_in_research = true",
            [STU_A2],
        )
        assert_true(remaining_b2 == 0, f"Kỳ vọng 0 dòng include_in_research=true sau khi rút đồng ý, nhận {remaining_b2}")

        # Kiểm tra export_research_rows trả 0 dòng cho cả 2 học viên đã rút đồng ý
        c1.execute("begin")
        c1.execute("update private.research_export_settings set enabled = true")
        set_authenticated_role(c1, GV_A)
        exported_rows = c1.query("select * from public.export_research_rows($1::uuid)", [CLS_ADULT])
        c1.execute("rollback")
        assert_true(len(exported_rows) == 0, f"export_research_rows phải trả 0 dòng sau khi rút, nhận {len(exported_rows)}")
        print(f"  [PASS] Đ2B-B2: record_station_result chặn withdraw_consent (pg_blocking_pids={blockers_b2}) -> 0 dòng trong export_research_rows")

        # 4. Kiểm tra submit_consent D8 RPC: từ chối not_owner, điền under18, không bật ngược cờ lượt lịch sử
        c1.execute("begin")
        set_authenticated_role(c1, GV_B)
        try:
            c1.execute(
                "select public.submit_consent($1::uuid, $2::uuid, '2027-03-12'::date)",
                [CLS_U18, STU_U18],
            )
            raise AssertionError("Giảng viên khác lớp phải bị từ chối not_owner (42501)")
        except PgError as exc:
            assert_true(exc.sqlstate == "42501" and "not_owner" in exc.message, f"Sai mã lỗi not_owner: {exc}")
        finally:
            c1.execute("rollback")

        # Chủ lớp cấp phiếu cho học viên dưới 18 tuổi
        c1.execute("begin")
        set_authenticated_role(c1, GV_A)
        c1.execute(
            "select public.submit_consent($1::uuid, $2::uuid, '2027-03-12'::date)",
            [CLS_U18, STU_U18],
        )
        c1.execute("commit")
        u18_row = obs.query(
            "select adult_on, school_on, parent_on, withdrawn_at from public.consents where student_id = $1::uuid",
            [STU_U18],
        )[0]
        assert_true(
            u18_row[0] is None and str(u18_row[1]) == "2027-03-12" and str(u18_row[2]) == "2027-03-12" and u18_row[3] is None,
            f"submit_consent dưới 18 tuổi ghi sai cột: {u18_row}",
        )

        # Cấp lại đồng ý cho STU_A1 (vốn đã có lượt res_b1 với include_in_research = false) -> KHÔNG bật ngược cờ lượt cũ
        c1.execute("begin")
        set_authenticated_role(c1, GV_A)
        c1.execute(
            "select public.submit_consent($1::uuid, $2::uuid, '2027-03-13'::date)",
            [CLS_ADULT, STU_A1],
        )
        c1.execute("commit")
        inc_after_resubmit = obs.scalar(
            "select include_in_research from public.turn_results where id = $1::uuid",
            [res_b1],
        )
        assert_true(
            inc_after_resubmit is False,
            f"Cấp lại đồng ý KHÔNG được bật ngược include_in_research của lượt lịch sử (nhận {inc_after_resubmit})",
        )
        print("  [PASS] Đ2B-B3: submit_consent (not_owner 42501, under18 school_on+parent_on, không bật ngược lượt lịch sử)")
    finally:
        try:
            cleanup_fixtures(obs)
        finally:
            c1.close()
            c2.close()
            obs.close()


def validate_local_dsn(dsn: str, allow_non_local: bool) -> None:
    parsed = urllib.parse.urlparse(dsn)
    host = (parsed.hostname or "").lower()
    if not allow_non_local and host not in LOCAL_HOSTS:
        raise SystemExit(
            f"Từ chối chạy kiểm thử khóa trên máy chủ không phải local ({host}). "
            "Chỉ cho phép 127.0.0.1/localhost hoặc truyền --allow-non-local có chủ ý."
        )


def parse_args(argv: Sequence[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Kiểm thử tranh chấp khóa 2 kết nối PostgreSQL cho AIdRight (Đ2A & Đ2B)."
    )
    parser.add_argument(
        "--dsn",
        default=os.environ.get("DATABASE_URL") or DEFAULT_DSN,
        help=f"Chuỗi kết nối Postgres local (mặc định: {DEFAULT_DSN})",
    )
    parser.add_argument(
        "--test-consent",
        "--audit-consent",
        dest="test_consent",
        action="store_true",
        help="Chạy bộ kiểm thử khóa consent Đ2B (có bí danh --audit-consent).",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Chạy lần lượt cả bộ kiểm thử Đ2A và Đ2B.",
    )
    parser.add_argument(
        "--allow-non-local",
        action="store_true",
        help="Cho phép kết nối host ngoài localhost (chỉ dùng cho môi trường thử nghiệm được duyệt).",
    )
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv if argv is not None else sys.argv[1:])
    validate_local_dsn(args.dsn, args.allow_non_local)

    if args.all:
        run_d2a_checks(args.dsn)
        run_d2b_consent_checks(args.dsn)
    elif args.test_consent:
        run_d2b_consent_checks(args.dsn)
    else:
        run_d2a_checks(args.dsn)

    print("HOÀN TẤT: Toàn bộ ca kiểm thử tranh chấp khóa đều PASS.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
