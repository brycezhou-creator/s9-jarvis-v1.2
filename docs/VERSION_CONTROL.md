# 📋 版本控制使用指南

## 🎯 目的

为前后端协作提供清晰的文件变更追踪机制，让后端开发能快速了解每次交付的更新内容。

---

## 📦 核心文件说明

### 1. `DELIVERY_LOG.md`（交付日志）
- **位置**：项目根目录
- **作用**：记录每次交付的版本信息、功能列表、文件变更
- **维护**：每次交付前手动更新

### 2. `snapshots/` 目录（文件快照）
- **位置**：项目根目录
- **作用**：自动生成的文件清单和元数据（行数、大小、修改时间）
- **生成**：运行 `npm run snapshot`
- **文件格式**：`snapshot-YYYYMMDD-HHMMSS.txt`

### 3. `scripts/` 目录（自动化脚本）
- `generate-snapshot.sh`：生成快照
- `compare-snapshots.sh`：对比快照差异

---

## 🚀 使用流程

### **情景 1：首次交付给后端（已完成）**

1. ✅ 生成基准快照
   ```bash
   npm run snapshot
   ```
   已生成：`snapshots/snapshot-20251215-133051.txt`

2. ✅ 编辑交付日志
   打开 `DELIVERY_LOG.md`，填写 v1.0 版本的交付内容（已完成）

3. 📤 打包交付
   - 将整个项目文件夹压缩发给后端
   - 特别提醒后端查看 `DELIVERY_LOG.md`

---

### **情景 2：后续更新交付**

#### 步骤 1：开发新功能
正常开发，修改/新增文件...

#### 步骤 2：生成新快照
```bash
npm run snapshot
```
会生成新的快照文件，如：`snapshots/snapshot-20251220-100000.txt`

#### 步骤 3：查看变更
```bash
npm run snapshot:compare
```

输出示例：
```
📝 文件变更统计：
  ✅ 新增文件: 3 个
     + src/components/NewFeature/index.tsx
     + src/config/newConfig.ts
     + docs/NEW_FEATURE.md
  
  ❌ 删除文件: 1 个
     - src/components/OldComponent.tsx
  
  📊 可能修改: 45 个文件
```

#### 步骤 4：更新交付日志
在 `DELIVERY_LOG.md` 中添加新版本记录：

```markdown
### v1.1 - 2024-12-20

**交付给后端日期**：2024年12月20日

**本次更新内容**：
- ✅ 新增 XXX 功能
- ✅ 修复 YYY Bug
- ✅ 优化 ZZZ 性能

**变更文件列表**：
- 新增：
  - src/components/NewFeature/index.tsx
  - src/config/newConfig.ts
- 修改：
  - store.ts (新增状态)
  - src/components/Classroom.tsx (路由更新)
- 删除：
  - src/components/OldComponent.tsx

**需要后端注意的变更**：
- 新增接口字段：`user.newProperty` (string)
- 接口 `/api/xxx` 请求参数格式变更
```

#### 步骤 5：发送给后端
- 压缩项目文件夹
- 在沟通工具中说明："已更新至 v1.1，详见 `DELIVERY_LOG.md`"

---

## 🛠️ 高级用法

### 手动对比两个快照

```bash
# 对比指定日期的快照
diff snapshots/snapshot-20251215-133051.txt snapshots/snapshot-20251220-100000.txt

# 只显示文件列表差异
diff \
  <(cat snapshots/snapshot-20251215-133051.txt | grep '\[.*\]' | cut -d']' -f1 | cut -d'[' -f2 | sort) \
  <(cat snapshots/snapshot-20251220-100000.txt | grep '\[.*\]' | cut -d']' -f1 | cut -d'[' -f2 | sort)
```

### 查看最新快照内容

```bash
cat snapshots/latest.txt
```

### 清理旧快照（保留最近 5 个）

```bash
cd snapshots
ls -t snapshot-*.txt | tail -n +6 | xargs rm
```

---

## 📊 快照文件结构示例

```
================================================
项目快照 - Project Snapshot
生成时间: 2024-12-15 13:30:51
================================================

## 核心源码文件 (src/)
---
[src/components/stages/Warmup/StudentWarmupView.tsx] - 245 行, 8924 字节, 修改于: 2024-12-15 10:23:15
[src/components/stages/Warmup/CoachWarmupView.tsx] - 318 行, 12456 字节, 修改于: 2024-12-15 10:25:42
...

## 组件文件 (components/)
---
[components/Classroom.tsx] - 375 行, 15234 字节, 修改于: 2024-12-14 16:45:23
...

## 配置文件
---
[package.json] - 27 行, 523 字节, 修改于: 2024-12-15 13:28:10
[store.ts] - 856 行, 32145 字节, 修改于: 2024-12-15 09:12:33
...
```

---

## ✅ 最佳实践

1. **每次交付前必做**：
   - 运行 `npm run snapshot`
   - 运行 `npm run snapshot:compare`（如果不是首次）
   - 更新 `DELIVERY_LOG.md`

2. **快照频率**：
   - 交付前必做
   - 大功能开发前/后
   - 每周至少一次（作为备份）

3. **日志记录**：
   - 功能描述要清晰
   - 接口变更要标注
   - 删除的功能要说明原因

4. **文件命名**：
   - 使用语义化的版本号（v1.0, v1.1, v2.0）
   - 日期格式统一（YYYY-MM-DD）

---

## 🔧 故障排查

### 问题 1：快照脚本无法执行

**现象**：运行 `npm run snapshot` 提示 "Permission denied"

**解决**：
```bash
chmod +x scripts/*.sh
```

### 问题 2：对比结果为空

**现象**：运行 `npm run snapshot:compare` 没有输出

**解决**：
- 确认至少生成过 2 次快照
- 检查 `snapshots/` 目录是否存在文件

### 问题 3：快照文件过大

**现象**：快照文件超过 1MB

**解决**：
- 正常现象，快照包含所有源码文件的元数据
- 如需压缩，可使用 `gzip snapshots/*.txt`

---

## 📞 协作建议

### 给后端的说明模板

```
嗨 [后端姓名]，

前端已更新至 v1.1 版本，主要变更：
1. [功能点1]
2. [功能点2]
3. [Bug修复]

📄 详细信息请查看项目根目录的 DELIVERY_LOG.md

🔍 快速对比：
- 可以使用 diff 工具对比两次快照文件
- 快照位置：snapshots/snapshot-*.txt
- 上次交付：snapshot-20251215-133051.txt
- 本次交付：snapshot-20251220-100000.txt

⚠️ 需要注意：
- [接口变更说明]
- [新增字段说明]

有问题随时联系！
```

---

## 🎓 总结

这套方案的优势：
- ✅ **无需 Git**：纯文本快照，任何人都能对比
- ✅ **自动化**：一行命令生成快照
- ✅ **可追溯**：每个版本都有详细记录
- ✅ **易协作**：后端能快速定位变更文件

下次交付只需 3 步：
1. `npm run snapshot`
2. 更新 `DELIVERY_LOG.md`
3. 打包发送 + 提醒后端查看日志

