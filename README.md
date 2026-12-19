# Cosmo Sandbox

> **Experimental · Thử nghiệm giới hạn của Astra 6.3**
>
> Astra 6.3 có thể đi xa đến đâu khi xây dựng một trình mô phỏng hấp dẫn 3D trên web? Dự án này kiểm chứng từng bước, từ độ chính xác của quỹ đạo đến khả năng tương tác theo thời gian thực. Các kết quả mô phỏng chỉ phục vụ thử nghiệm và học tập.

Phòng thí nghiệm hấp dẫn 3D trên web. **Phase 0** có trang đổi khoảng cách AU → km, quy ước SI, công cụ phát triển và kiểm thử. Hình hành tinh là minh họa tĩnh bằng CSS. Mô phỏng tương tác bắt đầu ở [The First Orbit](docs/GAME_DESIGN.md).

## Chạy cục bộ

Dùng Node.js 24 và npm. Sau khi tải dự án lần đầu:

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in ra. Nhập `0,5` hoặc `0.5` để đổi nửa AU. Dùng một dấu thập phân, không dùng dấu phân nhóm. Kết quả hiển thị tối đa 12 chữ số có nghĩa.

## Kiểm tra

```sh
npm run check
npx playwright install chromium --only-shell
npm run test:e2e
```

`check` kiểm tra danh mục skill, tài liệu, Vitest, TypeScript và bản build. Cài Chromium một lần cho mỗi phiên bản Playwright cần dùng. Playwright tự chạy Vite trên `127.0.0.1:4183` và đóng khi xong. `npm run preview` phục vụ bản đã build.

## Tài liệu

- [Lộ trình](docs/ROADMAP.md) · [Kiến trúc](docs/TECHNICAL_DESIGN.md) · [Quy ước vật lý](docs/PHYSICS.md)
- [Hướng dẫn cho agent](AGENTS.md) · [Kế hoạch Phase 0](docs/superpowers/plans/2026-12-19-foundation.md)
- 9 skill từ [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) kèm [Apache 2.0](.agents/LICENSE) và [NOTICE](.agents/NOTICE), cùng 5 skill thiên văn riêng đã lưu trong `.agents/skills/`.
