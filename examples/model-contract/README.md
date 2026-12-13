# 静态模型类型示例

[`static-application.type-example.ts`](static-application.type-example.ts) 是完整静态响应式对象的编译示例，从 `@zerp/ui/model` 导入构造器和业务类型。客户领域下有七个并列独立集合。单据栏目下的采购分类包含 AA 和 AB 两个领域，各自持有一个集合。领域没有整体查询、授权或保存。其业务回调仅声明，不能导入运行应用或当作运行验收证据。[`static-application.type-test.ts`](static-application.type-test.ts) 验证固定属性、值、层级和拒绝旧协议。

呈现边界见 [UI 结构](ui-structure.md)，实际可运行消费者见[模型示例](../model/README.md)。公开 model 与同一个 tgz 的物理独立安装是验收面。接口决定见 [#152](https://github.com/hansonyu183/zerp-ui/issues/152)，统一迁移见 [#159](https://github.com/hansonyu183/zerp-ui/issues/159)。类型源见 [BusinessModel 声明](../../src/model/business-model.ts)。
