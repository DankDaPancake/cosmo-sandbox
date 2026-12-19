# Cosmo Sandbox Phase 0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thiết lập project Web 3D có thể build, test và tiếp tục phát triển The First Orbit.

**Architecture:** TypeScript thuần giữ quy ước vật lý. React hiển thị trang khởi động; Three.js sẽ nhận snapshot từ lõi độc lập. Hướng dẫn agent và tài liệu theo phiên bản của dự án.

**Tech Stack:** Node.js 24, npm, TypeScript, Vite, React, Zustand, Three.js, Vitest, Playwright.

**Spec:** [Thiết kế đã duyệt](../../GAME_DESIGN.md)

## Global Constraints

- Web 3D ưu tiên desktop. Cài skill cấp project, không sửa cấu hình toàn máy.
- 9 skill GameDev và 5 skill riêng. Số thực 64-bit, hệ SI, tách hiển thị khỏi vật lý.
- Phase 0 dừng trước bộ tích phân, camera tương tác và mô phỏng chạy được.

## Review Focus

- Cài nhầm cả thư viện hoặc thiếu skill: kiểm kê đúng 14 tên.
- Máy khác không có đường dẫn cục bộ: kiểm tra đường dẫn tương đối và liên kết tài liệu.
- Đầu vào khoảng cách âm hoặc không hữu hạn: từ chối trước phép tính.
- Nhầm km thành m: kiểm tra 1 AU và vận tốc cỡ 29,8 km/s.
- Trình duyệt mở trang nhưng ứng dụng không mount: kiểm tra tiêu đề bằng Playwright.

---

### Task 1: Bộ hướng dẫn phát triển

**Files:** `AGENTS.md`, `.agents/skills/*/SKILL.md`, `skills-lock.json`, `docs/{GAME_DESIGN,PHYSICS,TECHNICAL_DESIGN,ROADMAP}.md`, `scripts/check-guides.mjs`.

**Interfaces:** Dùng danh mục GameDev và thiết kế đã duyệt; xuất `node scripts/check-guides.mjs` với mã thoát 0 nếu đủ hướng dẫn.

- [x] Viết kiểm tra `assert.deepEqual(actualNames, expectedNames)` và `assert.ok(existsSync(target))` cho liên kết tài liệu tương đối. Chạy trước khi cài, kỳ vọng thiếu skill.
- [x] Khởi tạo Git, cài 9 skill đã duyệt, viết 5 hướng dẫn theo tác vụ và phân công qua `AGENTS.md`.
- [x] Chốt SI, trục tọa độ, cách đo sai số, ranh giới các lớp và lộ trình trong `docs/`.
- [x] Chạy lại kiểm tra, yêu cầu đủ 14 tên, liên kết hợp lệ. Lưu mốc Git cục bộ.

### Task 2: Môi trường web và kiểm chứng đơn vị

**Files:** `package.json`, `package-lock.json`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/core/units.ts`, `tests/units.test.ts`, `playwright.config.ts`, `e2e/start.spec.ts`, `README.md`.

**Interfaces:** `auToMetres(distanceAu: number): number`, `G`, `SOLAR_MASS_KG`, `EARTH_MASS_KG`; `npm run check`, `npm run test:e2e`.

- [x] Cài dependency và tạo test Vitest `expect(auToMetres(1)).toBe(149597870700)`, `expect(() => auToMetres(x)).toThrow(RangeError)` với -1, NaN, Infinity, và `expect(Math.sqrt(G*(SOLAR_MASS_KG+EARTH_MASS_KG)/auToMetres(1))/1000).toBeCloseTo(29.8,1)`.
- [x] Tạo smoke test `await expect(page.getByRole('heading',{name:'Cosmo Sandbox'})).toBeVisible()`; xác nhận test đỏ khi chưa có module và trang.
- [x] Triển khai quy ước và trang khởi động tiếng Việt. Ghi hướng dẫn chạy và phạm vi trong README.
- [x] Chạy `npm run check` (hướng dẫn, Vitest, TypeScript, Vite build) và `npm run test:e2e` (Chromium); ghi nhận kết quả và lưu mốc Git cục bộ.
