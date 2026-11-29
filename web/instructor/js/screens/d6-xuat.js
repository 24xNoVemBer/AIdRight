/**
 * Màn D6 Xuất (Figma: 83:902).
 * Tạo và tải file CSV thật trên trình duyệt cho:
 * 1. Bản ghi luyện tập (hồ sơ Thông tư 19) — nút "Tải Excel cả lớp".
 * 2. Dữ liệu nghiên cứu đã ẩn danh (chỉ gồm người có phiếu đồng ý) — nút "Tải dữ liệu nghiên cứu".
 * Không làm xuất PDF từng người hay bản đồ nhiệt (thuộc Đ2).
 */

import {
  el,
  createButton,
  createInput,
} from "../../../app/js/components/index.js";
import {
  createInstructorShell,
  createPageHeader,
  createClassSubTabs,
} from "../shell.js";
import { triggerBrowserDownload } from "../csv.js";
import { createStationRemote } from "../../../app/js/screens/goi6/station-remote.js";

export const d6XuatScreen = {
  id: "d6-xuat",
  async render(ctx = {}) {
    const state = "mac-dinh";
    const classId = ctx.params?.classId || "ctd-07";
    const api = ctx.api;
    const go = ctx.go;

    const cls = await api.getClassDetail(classId);
    if (!cls || (ctx.params?.classId && cls.id !== classId)) {
      return createInstructorShell({
        screenId: "d6-xuat",
        stateName: state,
        go,
        children: [createPageHeader({title: "Xuất"}), el("p", {role: "status"}, "Không thể mở dữ liệu lớp này.")],
      });
    }

    const statusLive = el("p", {
      className: "ins-status-toast",
      role: "status",
      "aria-live": "polite",
      hidden: true,
    });

    function notifyDownload(payload) {
      statusLive.textContent = `Đã tạo tệp ${payload.filename}`;
      statusLive.hidden = false;
      if (typeof ctx.onDownload === "function") {
        ctx.onDownload(payload);
      }
    }

    async function download(makeFile) {
      statusLive.textContent = "Đang tạo tệp…";
      statusLive.hidden = false;
      try {
        const payload = await makeFile();
        triggerBrowserDownload(payload);
        notifyDownload(payload);
      } catch (error) {
        statusLive.textContent = error?.message === "research_export_disabled"
          ? "Xuất dữ liệu nghiên cứu đang được khóa."
          : "Không thể tạo đầy đủ tệp xuất. Hãy thử lại.";
      }
    }

    const header = createPageHeader({
      title: "Xuất",
      subtitle: `Lớp › ${cls.name} › Xuất`,
    });

    const subTabs = createClassSubTabs({
      activeTab: "xuat",
      classId: cls.id,
      detailState: cls.detailState || "can-thiep",
      under18: cls.under18,
      go,
    });

    const practiceCard = el(
      "section",
      { className: "ins-card", "aria-labelledby": "d6-practice-title" },
      [
        el(
          "h2",
          { className: "ins-card__title", id: "d6-practice-title" },
          "Bản ghi luyện tập (Excel)"
        ),
        el(
          "p",
          { className: "ins-card__body" },
          "Mỗi dòng một học viên: ngày tập, module, cấp đã đạt, các lỗi còn mắc. Dùng cho hồ sơ huấn luyện theo Thông tư 19."
        ),
        el(
          "p",
          { className: "ins-card__body" },
          "Đây là bản ghi luyện tập, không phải giấy xác nhận trình độ sơ cứu."
        ),
        createButton({
          label: "Tải Excel cả lớp",
          kind: "primary",
          fullWidth: false,
          onClick: () => download(() => api.exportPracticeCsv(cls.id)),
        }),
      ]
    );

    const researchCard = el(
      "section",
      { className: "ins-card", "aria-labelledby": "d6-research-title" },
      [
        el(
          "h2",
          { className: "ins-card__title", id: "d6-research-title" },
          "Dữ liệu nghiên cứu (đã ẩn danh)"
        ),
        el(
          "p",
          { className: "ins-card__body" },
          "Chia theo nhóm can thiệp và đối chứng, gồm kiểm tra trước, sau và sau 2 tuần. Chỉ gồm người đã có phiếu đồng ý."
        ),
        createButton({
          label: "Tải dữ liệu nghiên cứu",
          kind: "secondary",
          fullWidth: false,
          onClick: () => download(() => api.exportResearchCsv()),
        }),
      ]
    );

    let reconciliationCard = null;
    if (typeof api.reconcilePendingResults === "function") {
      const file = el("input", { id: "d6-reconciliation-file", type: "file", accept: ".json,application/json" });
      const reason = createInput({ id: "d6-reconciliation-reason", label: "Lý do đối soát", maxLength: 200, required: true });
      const status = el("p", { role: "status", "aria-live": "polite" });
      let busy = false;
      let remote = null;
      let knownCopies = [];
      let unreadableCopy = false;
      const decisionsHost = el("div");
      const stable = value => JSON.stringify(value, function (key, v) {
        return v && typeof v === "object" && !Array.isArray(v)
          ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v;
      });
      const conflicts = item => {
        const id = String(item?.result?.id || "").toLowerCase();
        const peers = knownCopies.flatMap(c => c.items).filter(other => String(other?.result?.id || "").toLowerCase() === id);
        return peers.some(other => stable(other) !== stable(item));
      };
      async function showDecisions(items, results) {
        decisionsHost.replaceChildren();
        if (!remote || typeof remote.reviewRecovery !== "function" || typeof api.reviewOfflineRecovery !== "function") return;
        let markers = [];
        try { markers = await remote.getReviewMarkers(); } catch { return; }
        for (let i = 0; i < items.length; i++) {
          const item = items[i], row = results[i];
          const id = String(item?.result?.id || "").toLowerCase();
          if (!id || row.result_id !== id || typeof row.fingerprint !== "string" || !/^[0-9a-f]{64}$/.test(row.fingerprint)) continue;
          const marker = markers.find(m => m.id === id && m.fingerprint === row.fingerprint);
          const final = row.final_decision === true ? row.disposition : null;
          const details = [
            el("p", {}, `Mã học viên: ${row.student_code || "—"} · Buổi: ${row.session_kind || "—"}`),
            el("p", {}, `Giờ thiết bị khai: ${item.result?.timestamp || "—"} · Bắt đầu: ${row.session_started_at || "—"} · Kết thúc: ${row.session_ended_at || "—"} · Hạn đối soát: ${row.review_deadline || "—"}`),
          ];
          const accept = marker ? marker.decision === "accept" : row.can_accept === true || final === "accepted_late";
          const reject = marker ? marker.decision === "reject" : row.can_reject === true || final === "rejected";
          if ((!accept && !reject) || (final && marker?.receipt)) {
            decisionsHost.appendChild(el("section", {}, details));
            continue;
          }
          const conflict = conflicts(item);
          const blocked = conflict || unreadableCopy;
          const evidence = el("select", {"aria-label":"Loại bằng chứng"}, [
            el("option", {value:"teacher_observed"}, "Giảng viên trực tiếp quan sát"),
            el("option", {value:"supervisor_confirmed"}, "Người giám sát xác nhận"),
            el("option", {value:"insufficient_evidence"}, "Không đủ bằng chứng"),
          ]);
          const explanation = createInput({label:"Lý do quyết định", maxLength:200, required:true});
          const confirmation = el("input", {type:"checkbox"});
          const reviewStatus = el("p", {role:"status", "aria-live":"polite"});
          let reviewing = false;
          async function decide(decision) {
            if (reviewing) return;
            const text = String(explanation.querySelector("input")?.value || "").trim();
            const evidenceType = evidence.value;
            if (!text || text.length > 200 || !evidenceType || (decision === "accept" && evidenceType === "insufficient_evidence")) {
              reviewStatus.textContent = "Chọn bằng chứng phù hợp và nhập lý do, tối đa 200 ký tự."; return;
            }
            if (decision === "accept" && !confirmation.checked) { reviewStatus.textContent = "Vui lòng xác nhận trước khi chấp nhận."; return; }
            reviewing = true;
            reviewStatus.textContent = "Đang gửi quyết định…";
            try {
              const result = await remote.reviewRecovery({item, fingerprint:row.fingerprint, decision,
                call:() => api.reviewOfflineRecovery(cls.id, item, row.fingerprint, decision, evidenceType, text)});
              if (result.ok) {
                const labels = {accepted_late:"đã chấp nhận lượt muộn", rejected:"đã từ chối lượt", confirmed_existing:"lượt đã có và khớp"};
                reviewStatus.textContent = `Máy chủ xác nhận: ${labels[result.receipt.status]}; đã lưu biên nhận trên thiết bị.`;
              }
              else if (result.serverAcknowledged) reviewStatus.textContent = "Máy chủ đã xác nhận, nhưng chưa lưu được biên nhận trên thiết bị. Hãy thử lại.";
              else {
                const denials = {
                  review_window_expired:"Máy chủ từ chối: đã hết hạn đối soát.",
                  review_not_eligible:"Máy chủ từ chối: lượt không đủ điều kiện.",
                  fingerprint_mismatch:"Máy chủ từ chối: nội dung không khớp mã đối chiếu.",
                  result_id_conflict:"Máy chủ từ chối: UUID có nội dung mâu thuẫn.",
                  assessment_required:"Máy chủ yêu cầu đối soát lại trước khi quyết định.",
                  not_owner:"Máy chủ từ chối quyền xử lý lớp.",
                  reason_required:"Máy chủ yêu cầu lý do quyết định.", evidence_required:"Máy chủ yêu cầu bằng chứng phù hợp.",
                };
                reviewStatus.textContent = denials[result.error]
                  ? `${denials[result.error]} Dữ liệu gốc và dấu giữ được bảo toàn.`
                  : "Chưa hoàn tất quyết định trên thiết bị. Dữ liệu gốc được giữ; hãy đối soát và thử lại.";
              }
            } catch { reviewStatus.textContent = "Chưa xác nhận được quyết định. Dữ liệu gốc được giữ."; }
            finally { reviewing = false; }
          }
          const actions = [];
          if (accept) actions.push(createButton({label:"Chấp nhận lượt muộn", kind:"secondary", fullWidth:false, disabled:blocked, onClick:()=>decide("accept")}));
          if (reject) actions.push(createButton({label:"Từ chối lượt muộn", kind:"secondary", fullWidth:false, disabled:blocked, onClick:()=>decide("reject")}));
          decisionsHost.appendChild(el("section", {}, [
            ...details,
            conflict ? el("p", {}, "Các bản trên thiết bị có cùng UUID nhưng khác nội dung; không thể quyết định.") : null,
            unreadableCopy ? el("p", {}, "Không thể quyết định khi có bản lưu chưa đọc được.") : null,
            el("label", {}, ["Bằng chứng ", evidence]), explanation,
            el("label", {}, [confirmation, " Tôi xác nhận bằng chứng và giờ hoàn thành đã khai trước khi chấp nhận."]),
            ...actions, reviewStatus,
          ]));
        }
      }
      const assessDeviceItems = typeof api.assessOfflineRecovery === "function"
        ? api.assessOfflineRecovery.bind(api) : api.reconcilePendingResults.bind(api);
      async function submitItems(items, fromDevice = false) {
        const explanation = String(reason.querySelector("input")?.value || "").trim();
        if (!explanation || explanation.length > 200) { status.textContent = "Vui lòng nhập lý do đối soát, tối đa 200 ký tự."; return; }
        if (!Array.isArray(items) || items.length > 100) { status.textContent = "Tệp không hợp lệ hoặc vượt giới hạn 100 lượt."; return; }
        if (busy) return;
        busy = true;
        try {
          const assessor = fromDevice ? assessDeviceItems : api.reconcilePendingResults.bind(api);
          const response = await assessor(cls.id, items, explanation);
          if (!Array.isArray(response?.results) || response.results.length !== items.length) throw new Error("invalid_response");
          const names = {
            exact_match: "Đã có trên máy chủ và khớp",
            confirmed_existing: "Đã có trên máy chủ và khớp",
            pending: "Chưa xác nhận",
            pending_review: "Chờ giảng viên xác minh",
            conflict: "Nội dung hoặc định danh khác",
            rejected: "Thông tin lớp, buổi, học viên hoặc trạm không khớp",
            unverifiable: "Không đủ dữ liệu đối chiếu",
          };
          const verificationNotes = {
            claimed_outside_window: "Giờ do thiết bị khai nằm ngoài buổi",
            missing_server_window: "Máy chủ thiếu mốc thời gian của buổi",
            missing_station: "Thiết bị chưa lưu trạm nguồn",
            session_open_retry: "Buổi còn mở",
            review_window_expired: "Đã hết hạn đối soát",
            unverified_completion: "Giờ thiết bị khai chưa được xác minh",
            invalid_payload: "Dữ liệu lượt không khớp định dạng",
            source_student_merged: "Hồ sơ nguồn đã được ghép",
            class_archived: "Lớp đã lưu trữ",
            server_match_other_receiving_station: "Máy chủ nhận qua trạm khác cùng buổi",
            server_match_without_receiving_station: "Bản ghi cũ thiếu trạm nhận",
          };
          if (response.results.some((r, i) => r.index !== i || !Object.hasOwn(names, r.status))) throw new Error("invalid_response");
          if (fromDevice) await showDecisions(items, response.results);
          else decisionsHost.replaceChildren();
          status.textContent = response.results.map((r, i) => {
            const note = Object.hasOwn(verificationNotes, r.verification) ? verificationNotes[r.verification] : "";
            const label = r.verification === "teacher_review_rejected" ? "Giảng viên đã từ chối lượt"
              : r.final_decision && r.disposition === "accepted_late" ? "Lượt muộn đã được giảng viên xác nhận"
              : names[r.status];
            return `Lượt ${i + 1}: ${label}${note ? ` · ${note}` : ""}`;
          }).join("\n") || "Bản này không có lượt nào.";
        } catch { status.textContent = "Không thể đối soát; dữ liệu gốc vẫn được giữ."; }
        finally { busy = false; }
      }
      const submit = createButton({ label: "Đối soát", kind: "secondary", fullWidth: false, onClick: async () => {
        const selected = file.files?.[0];
        if (!selected) { status.textContent = "Vui lòng chọn tệp đối soát."; return; }
        if (selected.size > 524288) { status.textContent = "Tệp vượt giới hạn 512 KiB; dữ liệu gốc vẫn được giữ."; return; }
        try { await submitItems(JSON.parse(await selected.text())); }
        catch { status.textContent = "Không thể đọc tệp; dữ liệu gốc vẫn được giữ."; }
      }});
      const copiesHost = el("div");
      const prepare = createButton({ label: "Kiểm tra dữ liệu trên thiết bị", kind: "secondary", fullWidth: false, onClick: async () => {
        if (busy) return;
        busy = true;
        copiesHost.replaceChildren();
        try {
          // Quyền chủ lớp phải được server xác nhận trước khi đọc storage trên thiết bị.
          const check = await assessDeviceItems(cls.id, [], "Kiểm tra quyền đối soát trên thiết bị");
          if (!Array.isArray(check?.results) || check.results.length !== 0) throw new Error("invalid_check");
          remote = ctx.reconciliationRemote || createStationRemote();
          const result = await remote.exportReconciliation({classId: cls.id});
          if (!result?.ok && !Array.isArray(result?.issues)) {
            status.textContent = "Không thể đọc đủ dữ liệu lớp này. Các bản gốc vẫn được giữ.";
            return;
          }
          const copies = Array.isArray(result.copies) ? result.copies : [];
          knownCopies = copies;
          decisionsHost.replaceChildren();
          const issues = Array.isArray(result.issues) ? result.issues : [];
          unreadableCopy = issues.length > 0;
          copiesHost.replaceChildren(...copies.map((copy) => {
            const source = copy.source === "indexeddb" ? "IndexedDB" : "localStorage";
            return el("div", {}, [
              createButton({
                label: `Đối soát bản ${source}`,
                kind: "secondary", fullWidth: false, onClick: () => submitItems(copy.items, true),
              }),
              copy.excludedCount ? el("p", {}, `Bản ${source} còn giữ ${copy.excludedCount} mục không đủ điều kiện.`) : null,
            ]);
          }), ...issues.map((issue) => {
            const source = issue.source === "indexeddb" ? "IndexedDB" : "localStorage";
            return el("p", {}, issue.error === "export_too_large"
              ? `Bản ${source} vượt giới hạn đối soát. Dữ liệu gốc vẫn được giữ.`
              : `Bản ${source} không thể đọc; vẫn có thể đối soát bản đọc được, nhưng không thể quyết định cho đến khi đọc đủ các bản. Dữ liệu gốc vẫn được giữ.`);
          }));
          status.textContent = copies.length
            ? "Chọn từng bản để đối soát. Dữ liệu gốc vẫn được giữ."
            : issues.length ? "Không thể đọc dữ liệu chờ trên thiết bị này." : "Không tìm thấy dữ liệu chờ trên thiết bị này.";
        } catch { status.textContent = "Không thể kiểm tra quyền hoặc dữ liệu trên thiết bị."; }
        finally { busy = false; }
      }});
      reconciliationCard = el("section", { className: "ins-card", "aria-labelledby": "d6-reconciliation-title" }, [
        el("h2", { className: "ins-card__title", id: "d6-reconciliation-title" }, "Đối soát lượt chờ"),
        el("p", { className: "ins-card__body" }, "Tệp chứa dữ liệu nhạy cảm. Đối soát tệp chỉ kiểm tra; quyết định chỉ thực hiện trên thiết bị gốc."),
        el("label", { for: "d6-reconciliation-file" }, "Tệp đối soát"), file, reason, submit, prepare, copiesHost, decisionsHost, status,
        typeof api.logout === "function" ? createButton({label:"Đăng xuất trên thiết bị này", kind:"secondary", fullWidth:false, onClick:async()=>{
          try { await api.logout(); decisionsHost.replaceChildren(); copiesHost.replaceChildren(); status.textContent = "Đã đăng xuất."; if (typeof go === "function") go("d0-dang-nhap"); }
          catch { status.textContent = "Không thể đăng xuất. Hãy thử lại."; }
        }}) : null,
      ]);
    }
    const grid = el("div", { className: "ins-export-grid" }, [
      practiceCard,
      researchCard,
      reconciliationCard,
    ]);

    return createInstructorShell({
      screenId: "d6-xuat",
      stateName: state,
      go,
      children: [header, subTabs, grid, statusLive],
    });
  },
};

export default d6XuatScreen;
