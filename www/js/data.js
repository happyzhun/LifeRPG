// 静态配置 — 与 v3-2 数据保持一致
export const AVATARS = [
  { id: 'a1', name: '开心绿', bg: '#7fb069', kamo: '(＾▽＾)' },
  { id: 'a2', name: '元气蓝', bg: '#6f9ec9', kamo: '(＾o＾)' },
  { id: 'a3', name: '呆粉', bg: '#e8a0b4', kamo: '(＾·＾)' },
  { id: 'a4', name: '淡定橙', bg: '#e0a05a', kamo: '(－ω－)' },
  { id: 'a5', name: '眨眼米', bg: '#d9b25f', kamo: '(^_−)b' },
  { id: 'a6', name: '大笑棕', bg: '#b98a5e', kamo: '(≧▽≦)' },
  { id: 'a7', name: '悠哉青', bg: '#8fb8c9', kamo: '(￣▽￣)' },
  { id: 'a8', name: '猫颜紫', bg: '#9b8ec4', kamo: '(･ω･)' },
  { id: 'a9', name: '安眠松', bg: '#6f9e91', kamo: '(－ᴗ－)' },
  { id: 'a10', name: '闪光陶', bg: '#c97b63', kamo: '(✧ω✧)' },
];

export const SYSTEM_TASKS = [
  { id: 'sys_health_1', name: '晨起拉伸', desc: '起床后做5分钟拉伸运动', cat: 'health', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_health_2', name: '喝够8杯水', desc: '今天喝够8杯水，保持水分', cat: 'health', count: { target: 8, unit: '杯' }, diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_health_3', name: '早睡早起', desc: '23:00前入睡，7:00前起床', cat: 'health', time: 'pm', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_health_4', name: '健康饮食', desc: '今天三餐健康，少吃零食', cat: 'health', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_health_5', name: '散步30分钟', desc: '出门散步或快走30分钟', cat: 'health', diff: 'easy', xp: 20, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_health_6', name: '运动一小时', desc: '进行30-60分钟有氧或力量训练', cat: 'health', diff: 'hard', xp: 50, gold: 15, type: 'daily', repeatable: true },
  { id: 'sys_health_7', name: '健康备餐', desc: '提前准备好明天的健康餐', cat: 'health', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_health_8', name: '眼部休息', desc: '每工作1小时休息眼睛5分钟', cat: 'health', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_health_9', name: '深蹲挑战', desc: '完成100个深蹲（可分组）', cat: 'health', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_health_10', name: '冥想15分钟', desc: '安静冥想，专注于呼吸', cat: 'health', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_learn_1', name: '阅读20分钟', desc: '专注阅读纸质书或电子书20分钟', cat: 'learning', diff: 'easy', xp: 20, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_learn_2', name: '学习新技能', desc: '学习一项新技能30分钟（编程/语言等）', cat: 'learning', diff: 'medium', xp: 40, gold: 12, type: 'daily', repeatable: true },
  { id: 'sys_learn_3', name: '观看教育视频', desc: '观看至少一个有深度的教育类视频', cat: 'learning', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_learn_4', name: '写一篇读书笔记', desc: '记录今天阅读的心得体会', cat: 'learning', time: 'pm', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_learn_5', name: '背诵单词/诗句', desc: '学习10个新单词或背诵一首诗', cat: 'learning', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_learn_6', name: '深度研究', desc: '深入研究一个主题至少1小时', cat: 'learning', diff: 'hard', xp: 55, gold: 16, type: 'daily', repeatable: true },
  { id: 'sys_learn_7', name: '复习旧知识', desc: '复习本周学过的内容，巩固记忆', cat: 'learning', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_learn_8', name: '听播客', desc: '听一期有营养的播客节目', cat: 'learning', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_eff_1', name: '制定今日计划', desc: '花10分钟规划今天的待办事项', cat: 'efficiency', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_eff_2', name: '番茄工作法', desc: '使用番茄钟完成至少3个专注时段', cat: 'efficiency', count: { target: 3, unit: '个番茄' }, diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_eff_3', name: '整理工作台', desc: '清理桌面，整理电脑文件', cat: 'efficiency', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_eff_4', name: '两分钟原则', desc: '完成所有只需2分钟就能做完的事', cat: 'efficiency', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_eff_5', name: '时间审计', desc: '记录并分析今天的时间使用情况', cat: 'efficiency', time: 'pm', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_eff_6', name: '完成最重要任务', desc: '优先完成今天最关键的1-3件事', cat: 'efficiency', diff: 'hard', xp: 45, gold: 14, type: 'daily', repeatable: true },
  { id: 'sys_eff_7', name: '减少碎片时间', desc: '今天减少30%的社交媒体使用', cat: 'efficiency', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_eff_8', name: '每日复盘', desc: '花10分钟回顾今天的得失', cat: 'efficiency', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_social_1', name: '主动问候', desc: '主动向朋友或同事发送问候消息', cat: 'social', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_social_2', name: '真诚赞美', desc: '真诚地赞美一个人', cat: 'social', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_social_3', name: '深度交流', desc: '与朋友进行一次有意义的对话', cat: 'social', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_social_4', name: '帮助他人', desc: '今天帮助一个人解决一个问题', cat: 'social', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_social_5', name: '社交媒体互动', desc: '在社交媒体发布有价值的内容', cat: 'social', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_social_6', name: '感谢表达', desc: '写一封感谢信或发一条感谢消息', cat: 'social', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_fin_1', name: '记录开支', desc: '记录今天的所有开支', cat: 'finance', time: 'pm', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_fin_2', name: '理财学习', desc: '学习一个理财知识或概念', cat: 'finance', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_fin_3', name: '消费克制', desc: '今天没有冲动消费', cat: 'finance', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_fin_4', name: '投资研究', desc: '研究一只股票或基金', cat: 'finance', diff: 'hard', xp: 45, gold: 14, type: 'daily', repeatable: true },
  { id: 'sys_fin_5', name: '制定预算', desc: '规划本周的开支预算', cat: 'finance', diff: 'medium', xp: 25, gold: 8, type: 'weekly', repeatable: true },
  { id: 'sys_mind_1', name: '感恩日记', desc: '写下今天值得感恩的3件事', cat: 'mindset', time: 'pm', diff: 'easy', xp: 20, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_mind_2', name: '正念呼吸', desc: '进行10分钟正念呼吸练习', cat: 'mindset', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_mind_3', name: '积极肯定', desc: '对着镜子做3分钟积极自我肯定', cat: 'mindset', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_mind_4', name: '情绪记录', desc: '记录今天的情绪变化和分析', cat: 'mindset', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_mind_5', name: '独处时间', desc: '给自己30分钟完全独处的时间', cat: 'mindset', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_mind_6', name: '数字排毒', desc: '今天至少1小时远离电子设备', cat: 'mindset', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_create_1', name: '自由写作', desc: '自由写作20分钟，不设主题', cat: 'creation', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_create_2', name: '创意素描', desc: '画一幅画或速写15分钟', cat: 'creation', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_create_3', name: '拍一张好照片', desc: '用手机拍出满意的照片', cat: 'creation', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_create_4', name: '制作视频', desc: '剪辑或制作一个短视频', cat: 'creation', diff: 'hard', xp: 50, gold: 15, type: 'weekly', repeatable: true },
  { id: 'sys_create_5', name: '写一首诗', desc: '创作一首原创诗歌', cat: 'creation', diff: 'medium', xp: 30, gold: 10, type: 'weekly', repeatable: true },
  { id: 'sys_create_6', name: '学习音乐', desc: '练习乐器或学习乐理知识', cat: 'creation', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_rest_1', name: '允许自己放空20分钟', desc: '什么目标都不用达成，单纯休息放松', cat: 'mindset', diff: 'easy', xp: 12, gold: 4, type: 'daily', repeatable: true },
  { id: 'sys_rest_2', name: '自我同情对话', desc: '对自己说一句温柔的话，接纳当下状态', cat: 'mindset', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_rest_3', name: '优先恢复睡眠', desc: '把睡觉当做今天最重要的事情', cat: 'health', time: 'pm', diff: 'medium', xp: 22, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_rest_4', name: '远离压力源片刻', desc: '短暂离开让你焦虑的事物，喘一口气', cat: 'mindset', diff: 'easy', xp: 14, gold: 4, type: 'daily', repeatable: true },

  // —— 普适成长任务(全年龄定向, 见 age/tags) ——
  { id: 'sys_fam_1', name: '共读绘本15分钟', desc: '和孩子一起读完一本绘本', cat: 'social', age: [22, 60], tags: ['family', 'social'], diff: 'easy', xp: 20, gold: 6, type: 'daily', repeatable: true },
  { id: 'sys_fam_2', name: '陪孩子搭积木或画画', desc: '放下手机，陪孩子玩一次创造游戏', cat: 'creation', age: [22, 60], tags: ['family', 'creation'], diff: 'easy', xp: 20, gold: 6, type: 'daily', repeatable: true },
  { id: 'sys_fam_3', name: '教孩子一件你会的事', desc: '把你擅长的事讲给下一代听', cat: 'learning', age: [20, 70], tags: ['family', 'learning'], diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_fam_4', name: '为家人做一顿饭', desc: '认真做一餐，端给在乎的人', cat: 'social', age: [16, 120], tags: ['cooking', 'family'], diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_fam_5', name: '给家人打个电话', desc: '聊聊今天，不问也行', cat: 'social', age: [6, 120], tags: ['family', 'social'], diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_fam_6', name: '无屏幕家庭时光', desc: '和家人共度一段不碰手机的时光', cat: 'social', age: [16, 120], tags: ['family', 'mindset'], diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_civ_1', name: '帮陌生人一个小忙', desc: '顺手之劳，也是公民肌肉', cat: 'social', age: [10, 120], tags: ['social', 'explore'], diff: 'easy', xp: 20, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_civ_2', name: '捐赠一件闲置', desc: '你的旧物是别人的刚需', cat: 'social', age: [10, 120], tags: ['social', 'explore'], diff: 'easy', xp: 20, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_civ_3', name: '参加一次志愿活动', desc: '把时间捐给更大的事', cat: 'social', age: [14, 120], tags: ['social', 'explore'], diff: 'hard', xp: 40, gold: 15, type: 'daily', repeatable: true },
  { id: 'sys_exp_1', name: '尝试一个全新领域', desc: '读/看/玩一个从未接触过的主题', cat: 'learning', age: [10, 120], tags: ['explore', 'learning'], diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_exp_2', name: '向人请教一个问题', desc: '不懂就问，是最快的进化', cat: 'learning', age: [6, 120], tags: ['learning', 'social'], diff: 'easy', xp: 20, gold: 6, type: 'daily', repeatable: true },
  { id: 'sys_exp_3', name: '做一次「如果我来做」推想', desc: '看到任何事，推演一遍自己的方案', cat: 'mindset', age: [12, 120], tags: ['learning', 'mindset'], diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
];

export const BADGES = [
  { id: 'first_task', name: '初次冒险', icon: '🌟', desc: '完成第一个任务', req: '完成任意任务1次', check: d => d.totalCompleted >= 1, story: '第一次点击「完成」，故事从这里开始。', prog: d => [d.totalCompleted, 1], },
  { id: 'ten_tasks', name: '初露锋芒', icon: '⚡', desc: '完成10个任务', req: '累计完成任务10次', check: d => d.totalCompleted >= 10, story: '十次完成，不是运气，是十次都选择了去做。', prog: d => [d.totalCompleted, 10], },
  { id: 'fifty_tasks', name: '身经百战', icon: '🗡️', desc: '完成50个任务', req: '累计完成任务50次', check: d => d.totalCompleted >= 50, story: '50 次之后，习惯已经开始替你发力。', prog: d => [d.totalCompleted, 50], },
  { id: 'hundred_tasks', name: '传奇勇士', icon: '👑', desc: '完成100个任务', req: '累计完成任务100次', check: d => d.totalCompleted >= 100, story: '100 次。回头看看，你已经走了很远。', prog: d => [d.totalCompleted, 100], },
  { id: 'five_hundred', name: '不朽传说', icon: '🏆', desc: '完成500个任务', req: '累计完成任务500次', check: d => d.totalCompleted >= 500, story: '500 次完成，这份记录本身就是说服力。', prog: d => [d.totalCompleted, 500], },
  { id: 'thousand_tasks', name: '永恒之星', icon: '💫', desc: '完成1000个任务', req: '累计完成任务1000次', check: d => d.totalCompleted >= 1000, story: '四位数。这已经不是坚持，是生活方式。', prog: d => [d.totalCompleted, 1000], },
  { id: 'streak_7', name: '一周达人', icon: '🔥', desc: '连续打卡7天', req: '连续打卡7天', check: d => d.streak >= 7, story: '七天，把「想」变成了「做」。', prog: d => [d.streak, 7], },
  { id: 'streak_30', name: '月之守护者', icon: '🌙', desc: '连续打卡30天', req: '连续打卡30天', check: d => d.streak >= 30, story: '整整一个月，你守住了和自己的约定。', prog: d => [d.streak, 30], },
  { id: 'streak_100', name: '百日修行', icon: '☀️', desc: '连续打卡100天', req: '连续打卡100天', check: d => d.streak >= 100, story: '一百天不间断。大多数人做不到，你做到了。', prog: d => [d.streak, 100], },
  { id: 'level_5', name: '崭露头角', icon: '🌱', desc: '达到5级', req: '角色等级达到5级', check: d => d.level >= 5, story: '5 级，起步稳。', prog: d => [d.level, 5], },
  { id: 'level_10', name: '小有所成', icon: '🌿', desc: '达到10级', req: '角色等级达到10级', check: d => d.level >= 10, story: '10 级，成长已经肉眼可见。', prog: d => [d.level, 10], },
  { id: 'level_25', name: '中流砥柱', icon: '🌳', desc: '达到25级', req: '角色等级达到25级', check: d => d.level >= 25, story: '25 级，你已是自己故事里的中坚力量。', prog: d => [d.level, 25], },
  { id: 'level_50', name: '行业大师', icon: '🏔️', desc: '达到50级', req: '角色等级达到50级', check: d => d.level >= 50, story: '50 级，时间和重复给出了答案。', prog: d => [d.level, 50], },
  { id: 'level_100', name: '传说之境', icon: '🌌', desc: '达到100级', req: '角色等级达到100级', check: d => d.level >= 100, story: '100 级，这个等级本身就是传奇。', prog: d => [d.level, 100], },
  { id: 'health_master', name: '健康达人', icon: '💚', desc: '完成50个健康任务', req: '完成健康类任务50次', check: d => d.catCompleted.health >= 50, story: '50 次健康任务，身体会记得你为它做的一切。', prog: d => [d.catCompleted.health, 50], },
  { id: 'learning_master', name: '博学之士', icon: '💙', desc: '完成50个学习任务', req: '完成学习类任务50次', check: d => d.catCompleted.learning >= 50, story: '读过的每一页都算数，这是第 50 次证明。', prog: d => [d.catCompleted.learning, 50], },
  { id: 'efficiency_master', name: '效率大师', icon: '💛', desc: '完成50个效率任务', req: '完成效率类任务50次', check: d => d.catCompleted.efficiency >= 50, story: '50 次专注，时间在你手里开始变多。', prog: d => [d.catCompleted.efficiency, 50], },
  { id: 'social_master', name: '社交达人', icon: '💗', desc: '完成50个社交任务', req: '完成社交类任务50次', check: d => d.catCompleted.social >= 50, story: '50 次主动连接，你让身边的人更有温度。', prog: d => [d.catCompleted.social, 50], },
  { id: 'finance_master', name: '理财专家', icon: '💜', desc: '完成50个财务任务', req: '完成财务类任务50次', check: d => d.catCompleted.finance >= 50, story: '50 次记账与规划，钱包和心态一起变稳。', prog: d => [d.catCompleted.finance, 50], },
  { id: 'mindset_master', name: '心灵导师', icon: '💠', desc: '完成50个心态任务', req: '完成心态类任务50次', check: d => d.catCompleted.mindset >= 50, story: '50 次调整心态，你学会了和自己相处。', prog: d => [d.catCompleted.mindset, 50], },
  { id: 'creation_master', name: '创意大师', icon: '❤️', desc: '完成50个创作任务', req: '完成创作类任务50次', check: d => d.catCompleted.creation >= 50, story: '50 次创作，你把想法变成了存在过的东西。', prog: d => [d.catCompleted.creation, 50], },
  { id: 'gold_1000', name: '小有积蓄', icon: '💰', desc: '累计获得1000金币', req: '累计获得金币1000', check: d => d.totalGold >= 1000, story: '第一笔小财富，每一枚都来自真实行动。', prog: d => [d.totalGold, 1000], },
  { id: 'gold_10000', name: '腰缠万贯', icon: '💎', desc: '累计获得10000金币', req: '累计获得金币10000', check: d => d.totalGold >= 10000, story: '四位数的金币，是坚持的复利。', prog: d => [d.totalGold, 10000], },
  { id: 'attr_50', name: '全能战士', icon: '⚔️', desc: '总属性达到50', req: '所有属性总和达到50', check: d => ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0) >= 50, story: '属性总分 50，能力在全面开花。', prog: d => [ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0), 50], },
  { id: 'attr_100', name: '传奇英雄', icon: '🛡️', desc: '总属性达到100', req: '所有属性总和达到100', check: d => ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0) >= 100, story: '属性总分 100，六边形战士就是你。', prog: d => [ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0), 100], },
  { id: 'all_cats', name: '全面发展', icon: '🌈', desc: '所有分类都有完成记录', req: '7个分类任务都至少完成1个', check: d => { const cats = ['health', 'learning', 'efficiency', 'social', 'finance', 'mindset', 'creation']; return cats.every(c => d.catCompleted[c] >= 1); }, story: '七个领域都有你的足迹，没有短板。', prog: d => [['health','learning','efficiency','social','finance','mindset','creation'].filter(c => d.catCompleted[c] >= 1).length, 7], },
  { id: 'daily_streak_365', name: '年度修行', icon: '🎋', desc: '连续打卡365天', req: '连续打卡365天', check: d => d.streak >= 365, story: '一年。这枚勋章值得挂在最显眼的位置。', prog: d => [d.streak, 365], },
  { id: 'night_owl', name: '夜猫子', icon: '🦉', desc: '在凌晨2点后完成一个任务', req: '凌晨2点后完成任务', check: d => d.nightOwl, story: '深夜的你也在前进——但也记得找时间休息。', },
  { id: 'early_bird', name: '早起鸟儿', icon: '🐦', desc: '在早上6点前完成一个任务', req: '早上6点前完成任务', check: d => d.earlyBird, story: '天还没亮你就出发了，清晨属于你。', },
  { id: 'streak_break', name: '重新开始', icon: '🔄', desc: '在断签后重新开始打卡', req: '断签后重新建立连续记录', check: d => d.streakAfterBreak, story: '断签不丢人，重新开始才是真本事。', },
  { id: 'custom_creator', name: '任务设计师', icon: '🎨', desc: '创建10个自定义任务', req: '创建自定义任务10个', check: d => d.customCreated >= 10, story: '10 个自定义任务，你开始为自己设计人生。', prog: d => [d.customCreated, 10], },
  { id: 'xp_10000', name: '经验达人', icon: '✨', desc: '累计获得10000经验值', req: '累计获得经验10000', check: d => d.totalXP >= 10000, story: '一万经验，全是行动的累积。', prog: d => [d.totalXP, 10000], },
  { id: 'xp_100000', name: '经验大师', icon: '🌟', desc: '累计获得100000经验值', req: '累计获得经验100000', check: d => d.totalXP >= 100000, story: '十万经验，这份图鉴以你为名。', prog: d => [d.totalXP, 100000], },
];

export const ATTRIBUTES = [
  { key: 'STR', name: '力量', icon: '💪', desc: '代表体能和意志力，影响运动类任务加成', color: '#7fb069',
    skill: { name: '体能', icon: '🏃', source: 'health' } },
  { key: 'INT', name: '智力', icon: '🧠', desc: '代表学习和思考能力，影响学习类任务加成', color: '#8fb8c9',
    skill: { name: '阅读力', icon: '📚', source: 'learning' } },
  { key: 'WIL', name: '意志', icon: '🔥', desc: '代表毅力和自律，影响每日坚持的成就感', color: '#d9a441',
    skill: { name: '自律', icon: '⏰', source: 'streak' } },
  { key: 'CHA', name: '魅力', icon: '✨', desc: '代表社交和表达能力，影响社交类任务加成', color: '#e8a598',
    skill: { name: '沟通力', icon: '💬', source: 'social' } },
  { key: 'FOC', name: '专注', icon: '🎯', desc: '代表专注力和效率，影响效率类任务加成', color: '#9b8ec4',
    skill: { name: '专注力', icon: '🧘', source: 'efficiency' } },
  { key: 'CRE', name: '创造力', icon: '🎨', desc: '代表创新和艺术天赋，影响创作类任务加成', color: '#c97b63',
    skill: { name: '创造力', icon: '💡', source: 'creation' } },
];

// 技能等级 = 对应属性/3 + 实践积累*系数，封顶 10
// ===== 属性由实践推导（不做手动分配） =====
// 完成同类任务积累实践权重（diff 越难权重越大，部分完成算一半），
// 属性 = 3 + floor(sqrt(W)/1.2)，封顶 25 —— 前期涨得快（即时反馈），后期慢（长期养成）。
// 从完成历史推导而非计数器：重置任务刷不了分，历史数据自动继承。
const DIFF_W = { easy: 1, medium: 2, hard: 3, legendary: 5 };
export const ATTR_BASE = 3, ATTR_CAP = 25;

export function practiceWeight(key, s) {
  const attr = ATTRIBUTES.find(a => a.key === key);
  const src = attr.skill.source;
  if (src === 'streak') return Object.keys(s.dailyCheckins || {}).length * 3;
  let w = 0;
  const byId = {};
  for (const t of SYSTEM_TASKS.concat(s.tasks || [])) byId[t.id] = t;
  for (const [id, dates] of Object.entries(s.taskCompletions || {})) {
    const t = byId[id];
    if (t && t.cat === src) w += (DIFF_W[t.diff] || 1) * dates.length;
  }
  for (const [id, dates] of Object.entries(s.taskPartDone || {})) {
    const t = byId[id];
    if (t && t.cat === src) w += (DIFF_W[t.diff] || 1) * 0.5 * dates.length;
  }
  return w;
}
export function attrValue(key, s) {
  const a = Math.floor(Math.sqrt(practiceWeight(key, s)) / 1.2);
  return Math.min(ATTR_CAP, ATTR_BASE + a);
}
export function attrProgress(key, s) {
  const val = attrValue(key, s);
  if (val >= ATTR_CAP) return { val, pct: 100 };
  const w = practiceWeight(key, s), a = val - ATTR_BASE;
  const wCur = Math.pow(1.2 * a, 2), wNext = Math.pow(1.2 * (a + 1), 2);
  return { val, pct: Math.max(0, Math.min(100, Math.round((w - wCur) / (wNext - wCur) * 100))) };
}
export function skillLevel(attrKey, s) {
  const attr = ATTRIBUTES.find(a => a.key === attrKey);
  const src = attr.skill.source;
  const practice = src === 'streak' ? s.streak * 0.2 : (s.catCompleted[src] || 0) * 0.1;
  return Math.max(1, Math.min(10, Math.floor(attrValue(attrKey, s) / 3 + practice)));
}

// 勋章进度（数值型勋章可显示「还差多少」）
export function badgeProgress(b, s) {
  if (!b.prog) return null;
  try {
    const [cur, target] = b.prog(s);
    return { cur: Math.max(0, Math.min(cur, target)), target, ratio: target ? Math.min(1, cur / target) : 0 };
  } catch (e) { return null; }
}

export const WISE_WORDS = {
  normal: [
    '成长不是直线向上，波浪前进才是生活常态。',
    '每一小步都算数，不必追求一下子脱胎换骨。',
    '今天的努力，不需要立刻看到回报。',
    '把目标放长远，不必苛责当下的自己。',
    '你不需要很有纪律才能开始，开始本身就是纪律。',
    '习惯的力量来自重复，不是来自热情。',
    '比较是偷走快乐的贼，昨天的自己是唯一的对手。',
    '先完成，再完美。粗糙的开始胜过精致的拖延。',
    '真正改变人生的，是那些不起眼的日常。',
    '慢即是快，稳即是远。',
    '做一件小事，好过计划十件大事。',
    '你现在的每一次坚持，都在给未来的自己存钱。',
  ],
  lowEffort: [
    '今天没有产出也没关系，照顾情绪同样重要。',
    '允许自己放空，休息不是偷懒。',
    '状态起伏是人的本能，不必为此自责。',
    '放过自己，明天又是新的机会。',
    '种子在土里的时候，看起来也毫无动静。',
    '低产出的日子，是在给下一次冲刺蓄力。',
    '今天只做一件事，也算向前挪了一步。',
    '别用最好状态的标准，审判疲惫时的自己。',
  ],
  highStreak: [
    '你已经坚持很久啦，记得给自己留休息空间。',
    '持续努力可贵，但不要透支自己。',
    '别忘了，进步不需要一刻不停。',
    '连续打卡是奖励，不是枷锁。',
    '走到这里，靠的不是意志，是你搭起来的系统。',
    '回头看看，你已经翻过了不少山。',
    '保持的节奏比强度更重要，稳住就好。',
    '得意时记得抬头，看看更远的目标。',
  ],
  afterBreak: [
    '重新开始本身就是一件很勇敢的事。',
    '过去的中断不代表一切归零，继续往前走就好。',
    '不必纠结已经过去的日子，把握当下。',
    '断掉的是记录，不是能力。',
    '回家的路一直都在，你只是绕了一段。',
    '跌倒的地方不是终点，是故事的另一章。',
    '恢复期的你，比巅峰期的你更需要耐心。',
    '能再次打开这个页面，就已经赢了昨天的犹豫。',
  ],
};

// 宝箱奖励改为声明式数据（v3-2 用函数闭包，无法序列化/测试）
// apply.type: xp | petGrow | xpBoost | goldRefund | fixStreak | levelUp
// (attrPoint/allAttr 已退役: 属性由实践推导, 不可购买——旧存档出现时按无效果处理)
export const SHOP_CHESTS = [
  {
    id: 'chest_small', icon: '📦', name: '初级宝箱', cost: 50,
    desc: '小额经验、金币、滋养零食', limitType: 'daily', limitCount: 3, isCustom: false,
    rewards: [
      { title: '经验+100', desc: '获得100点经验值', apply: { type: 'xp', amount: 100 } },
      { title: '经验+20', desc: '获得20点经验值', apply: { type: 'xp', amount: 20 } },
      { title: '经验+10', desc: '获得10点经验值', apply: { type: 'xp', amount: 10 } },
      { title: '经验+5', desc: '获得5点经验值', apply: { type: 'xp', amount: 5 } },
      { title: '滋养零食', desc: '宠物成长进度+1天, 早日破壳长大', apply: { type: 'petGrow', amount: 1 } },
      { title: '金币返还30', desc: '返还30金币', apply: { type: 'goldRefund', amount: 30 } },
      { title: '金币返还20', desc: '返还20金币', apply: { type: 'goldRefund', amount: 20 } },
      { title: '金币返还15', desc: '返还15金币', apply: { type: 'goldRefund', amount: 15 } },
      { title: '金币返还5', desc: '返还5金币', apply: { type: 'goldRefund', amount: 5 } },
    ],
  },
  {
    id: 'chest_mid', icon: '🎁', name: '中级宝箱', cost: 200,
    desc: '丰厚经验，双倍经验卡，打卡修复', limitType: 'daily', limitCount: 2, isCustom: false,
    rewards: [
      { title: '经验+400', desc: '获得400点经验值', apply: { type: 'xp', amount: 400 } },
      { title: '双倍经验卡', desc: '下一个完成的任务经验翻倍', apply: { type: 'xpBoost', amount: 1 } },
      { title: '断签修复', desc: '修复一次断签，恢复连续天数', apply: { type: 'fixStreak' } },
      { title: '金币返还100', desc: '返还100金币', apply: { type: 'goldRefund', amount: 100 } },
      { title: '金币返还130', desc: '返还130金币', apply: { type: 'goldRefund', amount: 130 } },
      { title: '金币返还120', desc: '返还120金币', apply: { type: 'goldRefund', amount: 120 } },
      { title: '金币返还180', desc: '返还180金币', apply: { type: 'goldRefund', amount: 180 } },
      { title: '金币返还150', desc: '返还150金币', apply: { type: 'goldRefund', amount: 150 } },
    ],
  },
  {
    id: 'chest_rare', icon: '💎', name: '稀有宝箱', cost: 800,
    desc: '大量经验，成长加速，双倍经验', limitType: 'daily', limitCount: 1, isCustom: false,
    rewards: [
      { title: '经验+1000', desc: '获得1000经验值', apply: { type: 'xp', amount: 1000 } },
      { title: '滋养零食×2', desc: '宠物成长进度+2天', apply: { type: 'petGrow', amount: 2 } },
      { title: '双倍经验卡×2', desc: '接下来两个完成的任务经验翻倍', apply: { type: 'xpBoost', amount: 2 } },
      { title: '金币返还550', desc: '返还550金币', apply: { type: 'goldRefund', amount: 550 } },
      { title: '金币返还750', desc: '返还750金币', apply: { type: 'goldRefund', amount: 750 } },
    ],
  },
  {
    id: 'chest_legend', icon: '👑', name: '传说宝箱', cost: 2000,
    desc: '顶级奖励，稀有增益', limitType: 'once', limitCount: 1, isCustom: false,
    rewards: [
      { title: '经验+3000', desc: '获得3000点经验', apply: { type: 'xp', amount: 3000 } },
      { title: '滋养零食×3', desc: '宠物成长进度+3天', apply: { type: 'petGrow', amount: 3 } },
      { title: '双倍经验卡×3', desc: '接下来三个完成的任务经验翻倍', apply: { type: 'xpBoost', amount: 3 } },
      { title: '金币返还2050', desc: '返还2050金币', apply: { type: 'goldRefund', amount: 2050 } },
      { title: '等级直接+1', desc: '角色等级提升1级', apply: { type: 'levelUp' } },
    ],
  },
];

export const TIME_LABEL = { am: ['🌅', '晨间'], noon: ['☀️', '午间'], pm: ['🌙', '晚间'] };
export const CAT_LABEL = { health: '健康', learning: '学习', efficiency: '效率', social: '社交', finance: '财务', mindset: '心态', creation: '创作', custom: '自定义' };
export const CAT_ICON = { health: '💚', learning: '💙', efficiency: '💛', social: '💗', finance: '💜', mindset: '💠', creation: '❤️', custom: '🎯' };
export const DIFF_LABEL = { easy: '简单', medium: '中等', hard: '困难', legendary: '传奇' };
export const TYPE_LABEL = { once: '一次性', daily: '每日', weekly: '每周' };
