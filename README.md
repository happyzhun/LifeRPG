# Life RPG · 人生成长系统

> 把生活过成一场游戏：完成现实里的小事，攒经验、升等级、孵宠物——不靠焦虑驱动，靠陪伴和一点点成就感。

**Why · 为什么做这个**

做这个项目的初衷很简单：希望每个人都能成为更好的自己。

我们大多试过习惯打卡 App，它们提醒你该做什么，却很少让你觉得"做到了有人看见"。缺失的那一环，不是提醒，是正反馈。这个项目最初就是为身边的家人朋友做的——想为他们做点什么，让"坚持"这件事变得柔软一点：今天喝够水、早起、读了几页书，这些小事值得被认真地记一笔，也值得有一只破壳而出的小家伙替你高兴。

后来我们把这份心意放进了开源，如果你也想认真生活，它就是为你做的。

**给谁用 · Who is this for**

- **给孩子**：早睡、刷牙、阅读、收拾书包，都是一个个小任务。完成就有 XP 和金币，还有一只蛋在慢慢孵化——习惯养成不需要催促，需要盼头。没有惩罚机制，断了一天随时可以重新开始，孩子不会因为"失败"而关掉它。
- **给家人**：给爸妈装一个，喝水、散步、按时吃饭也能被认真记录。可以开每日提醒，到点轻轻一句，像家人随口的一句关心。数据全在本地，长辈用着也安心。
- **给朋友**：把 APK 发过去，就是一句"好好生活"。朋友之间不用比谁打卡多，只需要偶尔互晒一张今日日志，看见彼此在变好。

**How · 怎么玩**

- 完成一个习惯任务 → 得 XP（经验）和金币
- XP 攒够升级，六维属性（身体/心智/社交/创造/秩序/意志）随任务类型成长
- 金币在商店换宝箱，开出道具帮你不中断（连击护盾、经验加成……）
- 最重要的：攒够孵化值，一颗蛋会破壳——狐狸、柴犬、水豚、小熊猫……23 种像素宠物，每只都有自己的性格和台词，会陪你过日子
- 连续天数有护盾机制：偶尔断一天，不清零、不惩罚

**Design Principles · 设计原则**

- 没有惩罚。不打卡不会掉级、不会变差，只有"继续会更好"。
- 不制造焦虑。没有红点轰炸，没有"你已经落后了"。
- 情感化功能是锦上添花，不是主角。宠物只在一张小卡里待着，不抢任务的位置——适合全年龄、全性别。
- 数据全在本地。不注册、不上云，你的记录只属于你。
- 中英双语，界面语言跟随系统，可随时切换。英文不是机翻，按英语母语者的表达习惯重写。

**功能一览**

- 习惯任务：预设任务库 + 自定义任务，按"For you"兴趣推荐
- 成长系统：等级、XP、六维属性、技能树式成长
- 勋章墙：真实成就解锁，不是签到里程
- 宠物：23 种、四档稀有度（N/R/SR/SSR），孵化动画、阶段成长、互动台词
- 连击护盾与宝箱经济：帮助"重新开始"比惩罚"断掉"更重要
- 完全离线可用（PWA + Capacitor 封装 Android）

**Screenshots**

| | | |
|---|---|---|
| ![home zh](preview/readme_home_zh.png) | ![home en](preview/readme_home_en.png) | ![tasks](preview/readme_tasks_en.png) |
| ![daily card](preview/readme_daily_card.png) | | |

**晒出你的成长 · Share your day**

完成当日任务后，总览页会出现「🌙 今日日志」——一键生成一张当天的成长卡片：日期、完成了什么、今日 XP、连续天数，还有你自己的宠物和你的"今日标签"。长按保存，发到朋友圈、家人群都行。

宠物破壳、升级、勋章点亮同样会生成纪念卡。

欢迎你到 [Issues](../../issues) 晒出你的每日成长和宠物——尤其是孩子和爸妈的第一张日志卡，我们真的很想看。也期待你的宠物秀：23 种宠物，每人的都不一样。

**Install · 安装**

Android：到 [Releases](../../releases) 下载最新 release APK 安装即可（无广告、无权限索取之外的东西）。发给家人时，直接把下载好的 APK 文件传过去就行，不需要应用商店。

> 小问题自查：升级后界面没变化？到 系统设置 → 应用 → 存储 → 清除缓存 即可（数据不会丢；新版本已不会再出现这种情况）。

从源码运行：

```bash
git clone https://github.com/happyzhun/LifeRPG.git
cd LifeRPG
npm install
npx cap sync android
cd android && ./gradlew assembleDebug   # JDK 21 + Android SDK
```

**Tech**

原生 JavaScript（零框架）· CSS 设计令牌 · Canvas 像素宠物（每只都是程序绘制）· Service Worker 离线 · Capacitor 7 → APK

**License**

MIT

---

## English

**Why this exists.** The intention is simple: help everyone become a better version of themselves. Habit apps remind you what to do; they rarely make you feel that *showing up counts*. This project started as something made for the people close to me — a way to make "keeping at it" feel gentler. Drinking enough water, getting up early, reading a few pages: small wins deserve to be recorded, and deserve a little pixel creature hatching out to celebrate with you.

**How it works.** Complete real-life habits → earn XP and gold → level up six life attributes → open chests for streak-protecting items → hatch one of 23 pixel pets that live with you. No punishment, ever: a broken streak never zeroes you out — shields and second chances are the point.

**Principles.** No shame mechanics. No red-dot spam. Emotional features (pets) stay one card small — this app is for every age and gender. All data stays on your device; no account, no cloud. Fully bilingual (zh/en), and the English is written, not machine-translated.

**Who it's for.** Kids — brushing teeth, bedtime, reading become quests with XP and a pet egg to hatch; no punishment, so a missed day never means "I failed." Family — a gentle daily nudge for parents and partners, recording the small things like water and walks. Friends — sending someone the APK is just another way of saying "take care of yourself."

**Share your day.** Finished something today? The overview generates a daily growth card — your quests, XP, streak, your pet, and a tag for the day. Long-press to save, share it anywhere. Pet hatches and badges get cards too. Bring yours to the Issues — we especially want to see your kid's and your parents' first daily card, and every pet show. All 23 pets roll differently, so no two collections look alike.

Built with vanilla JS, Canvas-drawn pets, Service Worker offline support, and Capacitor 7. MIT licensed.

