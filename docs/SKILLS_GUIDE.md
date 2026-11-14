# Codex Skills — recommendation and installation guide (Nov 2026)

## Skill vs repo instructions vs plugin

- `AGENTS.md`: always-on repository rules and ownership boundaries (Codex recognizes this special filename).
- `.agents/skills/<skill-name>/SKILL.md`: reusable, conditional workflow with YAML `name` and `description` metadata.
- Plugin: can add workflows **plus** hooks/tools/config; requires careful trust review.
- Skills do not magically supply AI vision ability, medical expertise, or test results. They help Codex work consistently.

## Recommended, prioritize by value

| Priority | Name | Scope | Source/Action |
|---|---|---|---|
| P0 | `first-aide-state-machine` | Project-specific state transitions, errors, config/tests | **Included in this kit**; no external install |
| P0 | `first-aide-signal-contract` | Han–Vinh schema, mock vs live and event counting | **Included in this kit** |
| P0 | `first-aide-verification` | Test/review discipline, honest evidence | **Included in this kit** |
| P1 | **Ponytail** | Smallest complete change, code reuse, avoid bloat | third-party; inspect then install |
| P1 | **skill-creator** | Author/test/update custom reusable skills | Codex built-in (check available skills first) |
| P2 | **Playwright** | Real browser smoke/interaction tests | check installed Codex skills; install if needed |
| P2 | **frontend-design** | Intentional visual design for Figma screens | third-party, only if visual work needs it |
| Later | Figma plugin / browser tools | Pull design details (if team grants access) | needs authorized access; no private-link guessing |

## Skills chung nên cân nhắc cho mọi dự án lập trình

| Workflow/skill | Giá trị thực tế | Hành động khuyến nghị |
|---|---|---|
| **Ponytail / minimal-change** | Tránh đổi kiến trúc và thêm dependency không cần thiết | Cài sau khi review nguồn; ưu tiên `lite`/`full`, không áp dụng để bỏ qua kiểm thử |
| **Systematic debugging** | Tái hiện lỗi → giả thuyết → kiểm chứng → bản vá tối thiểu | Khi lặp lại ≥2 lần, yêu cầu `$skill-creator` xây skill dùng chung |
| **Test-first / regression** | Tạo failing test, sửa code, kiểm chứng regression | Có thể tạo skill dùng chung, nhưng ưu tiên project `first-aide-verification` hiện tại |
| **Git diff / PR review** | Soát change scope, API callers và test trước commit | Dùng quy tắc sẵn trong `AGENTS.md` trước, không cần cài skill riêng ngay |
| **Performance profiling** | Đo FPS/latency/bộ nhớ theo số liệu, không tối ưu bằng cảm giác | Chỉ tạo khi đã có ứng dụng chạy và baseline đo thật |
| **Frontend design** | Cải thiện UX, responsive, truy cập từ 2 m | Dùng có điều kiện, không thay thế Figma/thiết kế đã duyệt |
| **Browser automation (Playwright)** | Kiểm thử camera permission, navigation và UI smoke | Cài khi web app có thể chạy |

**Lưu ý:** Đây là *loại workflow đề xuất*, không phải tất cả đều là tên skill đã được xác minh tồn tại trên một kho cụ thể. Không nên cài nhiều gói không rõ tác giả; `AGENTS.md` + 3 skill dự án hiện đã phủ hầu hết nhu cầu Vòng 1. Xem `prompts/06-create-general-skills.md` nếu muốn Codex tự xây skill chung.

## Install custom project skills

Copy `.agents/skills/` from this kit into **the root of your actual repository**, after checking conflicts. Restart Codex (or start a new session) and ask it to list discovered skill names. Do not clone a copy of the skill into both project and global directory.

## Ponytail — verified primary author repo

**Author:** DietrichGebert. **Website:** https://github.com/DietrichGebert/ponytail

Official author instructions for Codex CLI (command availability depends on your installed Codex version):

```powershell
codex plugin marketplace add DietrichGebert/ponytail
codex plugin add ponytail@ponytail
```

Then open Codex `/hooks` and **review** lifecycle hooks before trusting; restart/new thread. This is not automatically installed by this kit. Alternative skills-only route using `npx skills` (inspect package/script before agreeing):

```powershell
npx skills add DietrichGebert/ponytail
```

Select Codex and prefer **project scope** where prompted. For low-risk first use: review `skills/ponytail/SKILL.md` first, and apply only to nonclinical refactor tasks. Ponytail's design goal is **minimal complete changes**, not necessarily fastest runtime; performance must be measured.

Sources: https://github.com/DietrichGebert/ponytail/blob/main/INSTALL.md ; https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md

## skill-creator — create additional skills when actually repetitive

Try asking Codex `$skill-creator` to design a skill scoped to a repeated task (e.g., phone-camera regression suite). For each skill require `name`, `description`, triggers, references, at least one dry-run eval, and no unneeded scripts. If Codex version has no creator available, make folder+SKILL.md manually.

Reference: https://github.com/openai/skills/blob/main/skills/.system/skill-creator/SKILL.md (legacy repository, verify official current guidance if tooling changes).

## Playwright — add only after web app exists

Ask Codex first to list installed skills. If not available, use `$skill-installer` to install **playwright** from its available curated list, if supported by installed version. Official example skill: https://github.com/openai/skills/tree/main/skills/.curated/playwright (old catalog is deprecated; check current OpenAI Plugins directory first).

Browser tests do **not** prove mobile physical camera/voice usability. Still manually test real phone over HTTPS.

## Frontend design — optional

Source: https://github.com/anthropics/skills/tree/main/skills/frontend-design . Review license and content. Ask Codex to inspect source and propose project-scoped install before running any command. Adapt to **existing Figma** instead of replacing brand specs.

## Security checklist for third-party installs

- [ ] Verify author repo and precise skill folder/version/tag.
- [ ] Read `SKILL.md`, any executable scripts, package metadata and hooks.
- [ ] Check network/secret/tool permissions requested.
- [ ] Confirm no conflict with `AGENTS.md`, medical gates or Han code ownership.
- [ ] Install only one skill/plugin at a time and check what files changed.
- [ ] Avoid auto-installing huge “everything skills” bundles.

## Example prompt for Codex to inspect candidates

“Read the candidate skill from its author's GitHub repository, list files/scripts/hooks, assess whether it overrides First AIde's `AGENTS.md`, and recommend install/skip. **Do not install or execute** until I approve.”
