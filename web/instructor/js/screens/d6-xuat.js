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
      async function submitItems(items) {
        const explanation = String(reason.querySelector("input")?.value || "").trim();
        if (!explanation || explanation.length > 200) { status.textContent = "Vui lòng nhập lý do đối soát, tối đa 200 ký tự."; return; }
        if (!Array.isArray(items) || items.length > 100) { status.textContent = "Tệp không hợp lệ hoặc vượt giới hạn 100 lượt."; return; }
        if (busy) return;
        busy = true;
        try {
          const response = await api.reconcilePendingResults(cls.id, items, explanation);
          if (!Array.isArray(response?.results) || response.results.length !== items.length) throw new Error("invalid_response");
          const names = { exact_match: "Đã có trên máy chủ và khớp", pending: "Chưa xác nhận", conflict: "Nội dung khác", unverifiable: "Không đủ dữ liệu đối chiếu" };
          if (response.results.some((r, i) => r.index !== i || !Object.hasOwn(names, r.status))) throw new Error("invalid_response");
          status.textContent = response.results.map((r, i) => `Lượt ${i + 1}: ${names[r.status]}`).join("; ") || "Bản này không có lượt nào.";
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
          const check = await api.reconcilePendingResults(cls.id, [], "Kiểm tra quyền đối soát trên thiết bị");
          if (!Array.isArray(check?.results) || check.results.length !== 0) throw new Error("invalid_check");
          const remote = ctx.reconciliationRemote || createStationRemote();
          const result = await remote.exportReconciliation({classId: cls.id});
          if (!result?.ok || !Array.isArray(result.copies)) { status.textContent = "Không thể đọc đủ dữ liệu lớp này; các bản gốc vẫn được giữ."; return; }
          copiesHost.replaceChildren(...result.copies.map((copy) => {
            const source = copy.source === "indexeddb" ? "IndexedDB" : "localStorage";
            return el("div", {}, [
              createButton({
                label: `Đối soát bản ${source}`,
                kind: "secondary", fullWidth: false, onClick: () => submitItems(copy.items),
              }),
              copy.excludedCount ? el("p", {}, `Bản ${source} còn giữ ${copy.excludedCount} mục không đủ điều kiện.`) : null,
            ]);
          }));
          status.textContent = result.copies.length
            ? "Chọn từng bản để đối soát. Dữ liệu gốc vẫn được giữ."
            : "Không tìm thấy dữ liệu chờ trên thiết bị này.";
        } catch { status.textContent = "Không thể kiểm tra quyền hoặc dữ liệu trên thiết bị."; }
        finally { busy = false; }
      }});
      reconciliationCard = el("section", { className: "ins-card", "aria-labelledby": "d6-reconciliation-title" }, [
        el("h2", { className: "ins-card__title", id: "d6-reconciliation-title" }, "Đối soát lượt chờ"),
        el("p", { className: "ins-card__body" }, "Tệp chứa dữ liệu nhạy cảm. Đối soát chỉ kiểm tra, không tạo hoặc xóa lượt."),
        el("label", { for: "d6-reconciliation-file" }, "Tệp đối soát"), file, reason, submit, prepare, copiesHost, status,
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
