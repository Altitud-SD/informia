import json
import re
import sqlite3
from dataclasses import dataclass
from typing import Any


@dataclass
class FakeExecuteResult:
    data: Any


class SqliteSupabaseHarness:
    def __init__(self) -> None:
        self.conn = sqlite3.connect(":memory:", check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA foreign_keys = ON;")
        self._init_schema()
        self.storage_objects: dict[tuple[str, str], bytes] = {}
        self.fail_on_table: str | None = None
        self.fail_on_rpc: str | None = None
        self.fail_storage: bool = False

    def _init_schema(self) -> None:
        self.conn.executescript(
            """
            CREATE TABLE professional_profiles (
              id TEXT PRIMARY KEY,
              full_name TEXT NOT NULL DEFAULT '',
              title TEXT NOT NULL DEFAULT 'Lic. en Psicopedagogía',
              license_info TEXT NOT NULL DEFAULT '',
              clinic_header TEXT NOT NULL DEFAULT '',
              contact_email TEXT NOT NULL DEFAULT '',
              phone TEXT NOT NULL DEFAULT '',
              signature_path TEXT,
              style_examples TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE patients (
              id TEXT PRIMARY KEY,
              owner_id TEXT NOT NULL,
              full_name TEXT NOT NULL,
              birth_date TEXT NOT NULL,
              gender TEXT NOT NULL DEFAULT 'X' CHECK (gender IN ('M', 'F', 'X')),
              school_name TEXT,
              education_level TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE reports (
              id TEXT PRIMARY KEY,
              owner_id TEXT NOT NULL,
              patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
              status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'final')),
              report_title TEXT NOT NULL DEFAULT 'INFORME PSICOPEDAGÓGICO',
              evaluation_date TEXT NOT NULL,
              age_at_evaluation TEXT NOT NULL DEFAULT '',
              education_snapshot TEXT NOT NULL DEFAULT '',
              referral_source TEXT NOT NULL DEFAULT '',
              reason_for_consultation TEXT NOT NULL DEFAULT '',
              attitude_during_eval TEXT NOT NULL DEFAULT '',
              clinical_perception TEXT NOT NULL DEFAULT '{}',
              generated_sections TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE report_test_results (
              id TEXT PRIMARY KEY,
              owner_id TEXT NOT NULL,
              report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
              template_code TEXT NOT NULL,
              variant TEXT,
              display_order INTEGER NOT NULL DEFAULT 0,
              raw_scores TEXT NOT NULL DEFAULT '{}',
              computed_analysis TEXT NOT NULL DEFAULT '{}',
              behavioral_observation TEXT NOT NULL DEFAULT '',
              created_at TEXT NOT NULL DEFAULT '2026-01-01T00:00:00Z'
            );
            """
        )
        self.conn.commit()

    def close(self) -> None:
        self.conn.close()

    def client_for_user(self, user_id: str) -> "_HarnessSupabaseClient":
        return _HarnessSupabaseClient(self, user_id)

    def seed_profile(self, user_id: str, **fields: Any) -> None:
        data = {
            "id": user_id,
            "full_name": fields.get("full_name", "Lic. Claudia Fontana"),
            "title": fields.get("title", "Lic. en Psicopedagogía"),
            "license_info": fields.get("license_info", "M.N. 202946"),
            "clinic_header": fields.get("clinic_header", "Consultorios Pellegrini"),
            "contact_email": fields.get("contact_email", "claudia@consultorio.com"),
            "phone": fields.get("phone", "1527312572"),
            "signature_path": fields.get("signature_path"),
            "style_examples": json.dumps(fields.get("style_examples", [])),
        }
        cols = ", ".join(data.keys())
        placeholders = ", ".join("?" for _ in data)
        self.conn.execute(
            f"INSERT OR REPLACE INTO professional_profiles ({cols}) VALUES ({placeholders})",
            tuple(data.values()),
        )
        self.conn.commit()

    def seed_patient(self, patient_id: str, owner_id: str, **fields: Any) -> None:
        data = {
            "id": patient_id,
            "owner_id": owner_id,
            "full_name": fields.get("full_name", "Rodrigo Alcaráz"),
            "birth_date": fields.get("birth_date", "2015-10-31"),
            "gender": fields.get("gender", "M"),
            "school_name": fields.get("school_name", "Instituto Pellegrini"),
            "education_level": fields.get("education_level", "5° Año Primario"),
        }
        cols = ", ".join(data.keys())
        placeholders = ", ".join("?" for _ in data)
        updates = ", ".join(f"{k} = excluded.{k}" for k in data if k != "id")
        self.conn.execute(
            f"INSERT INTO patients ({cols}) VALUES ({placeholders}) ON CONFLICT(id) DO UPDATE SET {updates}",
            tuple(data.values()),
        )
        self.conn.commit()

    def seed_report(self, report_id: str, owner_id: str, patient_id: str, **fields: Any) -> None:
        data = {
            "id": report_id,
            "owner_id": owner_id,
            "patient_id": patient_id,
            "status": fields.get("status", "draft"),
            "report_title": fields.get("report_title", "INFORME PSICOPEDAGÓGICO"),
            "evaluation_date": fields.get("evaluation_date", "2026-10-05"),
            "age_at_evaluation": fields.get("age_at_evaluation", ""),
            "education_snapshot": fields.get("education_snapshot", "5° Año Primario"),
            "referral_source": fields.get("referral_source", "Neurólogo"),
            "reason_for_consultation": fields.get("reason_for_consultation", "Dificultades de atención."),
            "attitude_during_eval": fields.get("attitude_during_eval", "Colaborador."),
            "clinical_perception": json.dumps(fields.get("clinical_perception", {})),
            "generated_sections": json.dumps(fields.get("generated_sections", [])),
        }
        cols = ", ".join(data.keys())
        placeholders = ", ".join("?" for _ in data)
        updates = ", ".join(f"{k} = excluded.{k}" for k in data if k != "id")
        self.conn.execute(
            f"INSERT INTO reports ({cols}) VALUES ({placeholders}) ON CONFLICT(id) DO UPDATE SET {updates}",
            tuple(data.values()),
        )
        self.conn.commit()

    def seed_test_result(self, result_id: str, owner_id: str, report_id: str, **fields: Any) -> None:
        data = {
            "id": result_id,
            "owner_id": owner_id,
            "report_id": report_id,
            "template_code": fields.get("template_code", "wisc_v"),
            "variant": fields.get("variant"),
            "display_order": fields.get("display_order", 0),
            "raw_scores": json.dumps(fields.get("raw_scores", {})),
            "computed_analysis": json.dumps(fields.get("computed_analysis", {})),
            "behavioral_observation": fields.get("behavioral_observation", ""),
            "created_at": fields.get("created_at", "2026-01-01T00:00:00Z"),
        }
        cols = ", ".join(data.keys())
        placeholders = ", ".join("?" for _ in data)
        self.conn.execute(
            f"INSERT OR REPLACE INTO report_test_results ({cols}) VALUES ({placeholders})",
            tuple(data.values()),
        )
        self.conn.commit()


class _HarnessTableQuery:
    def __init__(self, harness: SqliteSupabaseHarness, user_id: str, table_name: str) -> None:
        self._harness = harness
        self._user_id = user_id
        self._table = table_name
        self._select_clause = "*"
        self._filters: list[tuple[str, Any]] = []
        self._orders: list[tuple[str, str | None]] = []
        self._single = False
        self._update_payload: dict[str, Any] | None = None

    def select(self, clause: str) -> "_HarnessTableQuery":
        self._select_clause = clause
        return self

    def update(self, payload: dict[str, Any]) -> "_HarnessTableQuery":
        self._update_payload = payload
        return self

    def eq(self, column: str, value: Any) -> "_HarnessTableQuery":
        self._filters.append((column, value))
        return self

    def order(self, column: str, desc: bool = False, foreign_table: str | None = None) -> "_HarnessTableQuery":
        self._orders.append((column, foreign_table))
        return self

    def maybe_single(self) -> "_HarnessTableQuery":
        self._single = True
        return self

    def execute(self) -> FakeExecuteResult:
        if self._harness.fail_on_table == self._table:
            raise RuntimeError(f"Simulated failure on table {self._table}")

        if self._update_payload is not None:
            return self._exec_update()
        return self._exec_select()

    def _exec_update(self) -> FakeExecuteResult:
        assert self._update_payload is not None
        owner_col = "id" if self._table == "professional_profiles" else "owner_id"
        set_parts: list[str] = []
        params: list[Any] = []
        for col, val in self._update_payload.items():
            set_parts.append(f"{col} = ?")
            params.append(json.dumps(val) if isinstance(val, (dict, list)) else val)

        where_parts = [f"{owner_col} = ?"]
        params.append(self._user_id)
        for col, val in self._filters:
            where_parts.append(f"{col} = ?")
            params.append(val)

        sql = f"UPDATE {self._table} SET {', '.join(set_parts)} WHERE {' AND '.join(where_parts)}"
        self._harness.conn.execute(sql, tuple(params))
        self._harness.conn.commit()
        return FakeExecuteResult(data=[])

    def _exec_select(self) -> FakeExecuteResult:
        if self._table == "reports":
            return self._exec_reports_select()

        owner_col = "id" if self._table == "professional_profiles" else "owner_id"
        cols = self._select_clause.strip()
        where_parts = [f"{owner_col} = ?"]
        params: list[Any] = [self._user_id]
        for col, val in self._filters:
            where_parts.append(f"{col} = ?")
            params.append(val)

        sql = f"SELECT {cols} FROM {self._table} WHERE {' AND '.join(where_parts)}"
        cur = self._harness.conn.execute(sql, tuple(params))
        rows = [self._decode_row(dict(r)) for r in cur.fetchall()]
        if self._single:
            return FakeExecuteResult(data=rows[0] if rows else None)
        return FakeExecuteResult(data=rows)

    def _exec_reports_select(self) -> FakeExecuteResult:
        patient_match = re.search(r"patients!inner\(([^)]+)\)", self._select_clause)
        tests_match = re.search(r"report_test_results\(([^)]+)\)", self._select_clause)

        base_clause = re.sub(r",?\s*patients!inner\([^)]+\)", "", self._select_clause)
        base_clause = re.sub(r",?\s*report_test_results\([^)]+\)", "", base_clause).strip().strip(",")
        base_cols = [c.strip() for c in base_clause.split(",") if c.strip()]

        where_parts = ["r.owner_id = ?"]
        params: list[Any] = [self._user_id]
        for col, val in self._filters:
            where_parts.append(f"r.{col} = ?")
            params.append(val)

        select_cols = ", ".join(f"r.{c}" for c in base_cols)
        sql = f"SELECT {select_cols} FROM reports r WHERE {' AND '.join(where_parts)}"
        row = self._harness.conn.execute(sql, tuple(params)).fetchone()
        if not row:
            return FakeExecuteResult(data=None if self._single else [])

        result = self._decode_row(dict(row))

        if patient_match:
            p_cols = ", ".join(f"p.{c.strip()}" for c in patient_match.group(1).split(","))
            p_row = self._harness.conn.execute(
                f"SELECT {p_cols} FROM patients p INNER JOIN reports r ON r.patient_id = p.id WHERE r.id = ? AND p.owner_id = ?",
                (result["id"], self._user_id),
            ).fetchone()
            if not p_row:
                return FakeExecuteResult(data=None if self._single else [])
            result["patients"] = self._decode_row(dict(p_row))

        if tests_match:
            t_cols = ", ".join(c.strip() for c in tests_match.group(1).split(","))
            order_cols = [col for col, foreign in self._orders if foreign == "report_test_results"]
            order_sql = f" ORDER BY {', '.join(order_cols)}" if order_cols else ""
            t_rows = self._harness.conn.execute(
                f"SELECT {t_cols} FROM report_test_results WHERE report_id = ? AND owner_id = ?{order_sql}",
                (result["id"], self._user_id),
            ).fetchall()
            result["report_test_results"] = [self._decode_row(dict(tr)) for tr in t_rows]

        return FakeExecuteResult(data=result if self._single else [result])

    @staticmethod
    def _decode_row(row: dict[str, Any]) -> dict[str, Any]:
        for json_col in (
            "style_examples",
            "clinical_perception",
            "generated_sections",
            "raw_scores",
            "computed_analysis",
        ):
            if json_col in row and isinstance(row[json_col], str):
                row[json_col] = json.loads(row[json_col])
        return row


class _HarnessRpcCall:
    def __init__(self, harness: SqliteSupabaseHarness, user_id: str, name: str, params: dict[str, Any]) -> None:
        self._harness = harness
        self._user_id = user_id
        self._name = name
        self._params = params

    def execute(self) -> FakeExecuteResult:
        if self._harness.fail_on_rpc == self._name:
            raise RuntimeError(f"Simulated failure on rpc {self._name}")

        if self._name == "save_report_computation":
            report_id = self._params["p_report_id"]
            age = self._params["p_age_at_evaluation"]
            results = self._params.get("p_results") or []
            self._harness.conn.execute(
                "UPDATE reports SET age_at_evaluation = ? WHERE id = ? AND owner_id = ?",
                (age, report_id, self._user_id),
            )
            for item in results:
                self._harness.conn.execute(
                    "UPDATE report_test_results SET computed_analysis = ? WHERE id = ? AND report_id = ? AND owner_id = ?",
                    (json.dumps(item["computed_analysis"]), item["id"], report_id, self._user_id),
                )
            self._harness.conn.commit()
            return FakeExecuteResult(data=None)

        if self._name == "get_report_section_for_regeneration":
            report_id = self._params["p_report_id"]
            section_key = self._params["p_section_key"]
            row = self._harness.conn.execute(
                "SELECT generated_sections FROM reports WHERE id = ? AND owner_id = ?",
                (report_id, self._user_id),
            ).fetchone()
            if not row:
                return FakeExecuteResult(data=[])
            sections = json.loads(row["generated_sections"] or "[]")
            matched = next((s for s in sections if s.get("key") == section_key), None)
            return FakeExecuteResult(
                data=[{"has_sections": len(sections) > 0, "section": matched}]
            )

        if self._name == "update_report_section_content":
            report_id = self._params["p_report_id"]
            section_key = self._params["p_section_key"]
            new_content = self._params["p_new_content"]
            row = self._harness.conn.execute(
                "SELECT generated_sections FROM reports WHERE id = ? AND owner_id = ?",
                (report_id, self._user_id),
            ).fetchone()
            if not row:
                return FakeExecuteResult(data=None)
            sections = json.loads(row["generated_sections"] or "[]")
            found = False
            for sec in sections:
                if sec.get("key") == section_key:
                    sec["content"] = new_content
                    found = True
            if not found:
                return FakeExecuteResult(data=None)
            self._harness.conn.execute(
                "UPDATE reports SET generated_sections = ? WHERE id = ? AND owner_id = ?",
                (json.dumps(sections), report_id, self._user_id),
            )
            self._harness.conn.commit()
            return FakeExecuteResult(data=sections)

        raise ValueError(f"Unknown RPC: {self._name}")


class _HarnessStorageBucket:
    def __init__(self, harness: SqliteSupabaseHarness, bucket: str) -> None:
        self._harness = harness
        self._bucket = bucket

    def download(self, path: str) -> bytes:
        if self._harness.fail_storage:
            raise RuntimeError("Storage unavailable")
        key = (self._bucket, path)
        if key not in self._harness.storage_objects:
            raise FileNotFoundError(path)
        return self._harness.storage_objects[key]


class _HarnessStorage:
    def __init__(self, harness: SqliteSupabaseHarness) -> None:
        self._harness = harness

    def from_(self, bucket: str) -> _HarnessStorageBucket:
        return _HarnessStorageBucket(self._harness, bucket)


class _HarnessSupabaseClient:
    def __init__(self, harness: SqliteSupabaseHarness, user_id: str) -> None:
        self._harness = harness
        self._user_id = user_id
        self.storage = _HarnessStorage(harness)

    def table(self, name: str) -> _HarnessTableQuery:
        return _HarnessTableQuery(self._harness, self._user_id, name)

    def rpc(self, name: str, params: dict[str, Any]) -> _HarnessRpcCall:
        return _HarnessRpcCall(self._harness, self._user_id, name, params)
