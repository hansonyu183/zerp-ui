# UI 规范验证覆盖

运行 `pnpm check:ui-preferences:inventory --report` 查看逐条映射、断言入口及未覆盖项。来源为[规范](ui-preferences.md)和[覆盖清单](ui-preferences.coverage.json)。修改条款后先复核覆盖，再按编号后的 UTF-8 原文更新 `requirementSha256`。

清单校验不执行业务断言。[细节判断与交付清单](ui-preferences-quantification.md)列出人工判断范围。浏览器用例中的尺寸容差和视口样本不定义设计标准。

`pnpm test:ui-preferences` 验证源码入口。`pnpm check:ui-preferences` 另查独立安装的合成场景，证据见 `.scratch/package-check-*/evidence.json` 的 `scenarios.installed.assertions`。真实消费者另行验收。
