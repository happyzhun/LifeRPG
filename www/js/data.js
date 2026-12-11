import { t } from './i18n.js';
// 静态配置 — 与 v3-2 数据保持一致
export const AVATARS = [
  { id: 'a1', name: t('开心绿', 'Happy Green'), bg: '#7fb069', kamo: '(＾▽＾)' },
  { id: 'a2', name: t('元气蓝', 'Zippy Blue'), bg: '#6f9ec9', kamo: '(＾o＾)' },
  { id: 'a3', name: t('呆粉', 'Dazed Pink'), bg: '#e8a0b4', kamo: '(＾·＾)' },
  { id: 'a4', name: t('淡定橙', 'Zen Orange'), bg: '#e0a05a', kamo: '(－ω－)' },
  { id: 'a5', name: t('眨眼米', 'Wink Beige'), bg: '#d9b25f', kamo: '(^_−)b' },
  { id: 'a6', name: t('大笑棕', 'Grin Brown'), bg: '#b98a5e', kamo: '(≧▽≦)' },
  { id: 'a7', name: t('悠哉青', 'Chill Teal'), bg: '#8fb8c9', kamo: '(￣▽￣)' },
  { id: 'a8', name: t('猫颜紫', 'Cat Purple'), bg: '#9b8ec4', kamo: '(･ω･)' },
  { id: 'a9', name: t('安眠松', 'Sleepy Pine'), bg: '#6f9e91', kamo: '(－ᴗ－)' },
  { id: 'a10', name: t('闪光陶', 'Sparkle Terra'), bg: '#c97b63', kamo: '(✧ω✧)' },
];

export const SYSTEM_TASKS = [
  { id: 'sys_health_1', name: t('晨起拉伸', 'Morning stretch'), desc: t('起床后做5分钟拉伸运动', 'Stretch for 5 minutes after waking up'), cat: 'health', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_health_2', name: t('喝够8杯水', '8 glasses of water'), desc: t('今天喝够8杯水，保持水分', 'Hit 8 glasses of water today'), cat: 'health', count: { target: 8, unit: t('杯', 'glass') }, diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_health_3', name: t('早睡早起', 'Early to bed, early to rise'), desc: t('23:00前入睡，7:00前起床', 'Asleep by 11 PM, up by 7 AM'), cat: 'health', time: 'pm', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_health_4', name: t('健康饮食', 'Eat clean today'), desc: t('今天三餐健康，少吃零食', 'Healthy meals, light on snacks today'), cat: 'health', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_health_5', name: t('散步30分钟', 'Walk 30 minutes'), desc: t('出门散步或快走30分钟', 'Take a 30-minute walk outside'), cat: 'health', diff: 'easy', xp: 20, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_health_6', name: t('运动一小时', 'Work out an hour'), desc: t('进行30-60分钟有氧或力量训练', 'Do 30-60 min of cardio or strength'), cat: 'health', diff: 'hard', xp: 50, gold: 15, type: 'daily', repeatable: true },
  { id: 'sys_health_7', name: t('健康备餐', 'Meal prep'), desc: t('提前准备好明天的健康餐', 'Prep a healthy meal for tomorrow'), cat: 'health', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_health_8', name: t('眼部休息', 'Eye break'), desc: t('每工作1小时休息眼睛5分钟', 'Rest your eyes 5 min every hour of work'), cat: 'health', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_health_9', name: t('深蹲挑战', 'Squat challenge'), desc: t('完成100个深蹲（可分组）', 'Do 100 squats (sets allowed)'), cat: 'health', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_health_10', name: t('冥想15分钟', 'Meditate 15 min'), desc: t('安静冥想，专注于呼吸', 'Quiet meditation, focus on your breath'), cat: 'health', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_learn_1', name: t('阅读20分钟', 'Read 20 minutes'), desc: t('专注阅读纸质书或电子书20分钟', 'Read a book for 20 focused minutes'), cat: 'learning', diff: 'easy', xp: 20, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_learn_2', name: t('学习新技能', 'Learn a new skill'), desc: t('学习一项新技能30分钟（编程/语言等）', 'Practice a new skill for 30 min (code, a language)'), cat: 'learning', diff: 'medium', xp: 40, gold: 12, type: 'daily', repeatable: true },
  { id: 'sys_learn_3', name: t('观看教育视频', 'Watch a learning video'), desc: t('观看至少一个有深度的教育类视频', 'Watch one in-depth educational video'), cat: 'learning', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_learn_4', name: t('写一篇读书笔记', 'Write reading notes'), desc: t('记录今天阅读的心得体会', 'Jot down what you got out of today\'s reading'), cat: 'learning', time: 'pm', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_learn_5', name: t('背诵单词/诗句', 'Memorize words or verse'), desc: t('学习10个新单词或背诵一首诗', 'Learn 10 new words or a poem by heart'), cat: 'learning', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_learn_6', name: t('深度研究', 'Deep-dive research'), desc: t('深入研究一个主题至少1小时', 'Deep-dive one topic for at least an hour'), cat: 'learning', diff: 'hard', xp: 55, gold: 16, type: 'daily', repeatable: true },
  { id: 'sys_learn_7', name: t('复习旧知识', 'Review old lessons'), desc: t('复习本周学过的内容，巩固记忆', 'Review this week\'s material to lock it in'), cat: 'learning', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_learn_8', name: t('听播客', 'Listen to a podcast'), desc: t('听一期有营养的播客节目', 'Listen to one meaty podcast episode'), cat: 'learning', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_eff_1', name: t('制定今日计划', 'Plan your day'), desc: t('花10分钟规划今天的待办事项', 'Spend 10 min planning today\'s to-dos'), cat: 'efficiency', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_eff_2', name: t('番茄工作法', 'Pomodoro sessions'), desc: t('使用番茄钟完成至少3个专注时段', 'Do at least 3 pomodoro focus sprints'), cat: 'efficiency', count: { target: 3, unit: t('个番茄', 'pomodoros') }, diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_eff_3', name: t('整理工作台', 'Tidy your desk'), desc: t('清理桌面，整理电脑文件', 'Clear your desk, sort your files'), cat: 'efficiency', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_eff_4', name: t('两分钟原则', 'Two-minute rule'), desc: t('完成所有只需2分钟就能做完的事', 'Do everything you can finish in 2 minutes'), cat: 'efficiency', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_eff_5', name: t('时间审计', 'Time audit'), desc: t('记录并分析今天的时间使用情况', 'Track and review where your day went'), cat: 'efficiency', time: 'pm', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_eff_6', name: t('完成最重要任务', 'Do the big thing first'), desc: t('优先完成今天最关键的1-3件事', 'Finish today\'s top 1-3 things first'), cat: 'efficiency', diff: 'hard', xp: 45, gold: 14, type: 'daily', repeatable: true },
  { id: 'sys_eff_7', name: t('减少碎片时间', 'Scroll less today'), desc: t('今天减少30%的社交媒体使用', 'Use social media 30% less today'), cat: 'efficiency', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_eff_8', name: t('每日复盘', 'Daily review'), desc: t('花10分钟回顾今天的得失', 'Spend 10 min on today\'s wins and misses'), cat: 'efficiency', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_social_1', name: t('主动问候', 'Send a greeting'), desc: t('主动向朋友或同事发送问候消息', 'Send a friend or coworker a hello'), cat: 'social', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_social_2', name: t('真诚赞美', 'Give a compliment'), desc: t('真诚地赞美一个人', 'Give someone a real compliment'), cat: 'social', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_social_3', name: t('深度交流', 'Real conversation'), desc: t('与朋友进行一次有意义的对话', 'Have one meaningful talk with a friend'), cat: 'social', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_social_4', name: t('帮助他人', 'Help someone'), desc: t('今天帮助一个人解决一个问题', 'Help one person solve one problem today'), cat: 'social', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_social_5', name: t('社交媒体互动', 'Share something good'), desc: t('在社交媒体发布有价值的内容', 'Post something worth sharing'), cat: 'social', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_social_6', name: t('感谢表达', 'Say thank you'), desc: t('写一封感谢信或发一条感谢消息', 'Send someone a thank-you note'), cat: 'social', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_fin_1', name: t('记录开支', 'Log your spending'), desc: t('记录今天的所有开支', 'Log all of today\'s spending'), cat: 'finance', time: 'pm', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_fin_2', name: t('理财学习', 'Learn about money'), desc: t('学习一个理财知识或概念', 'Learn one new money concept'), cat: 'finance', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_fin_3', name: t('消费克制', 'No impulse buys'), desc: t('今天没有冲动消费', 'No impulse buys today'), cat: 'finance', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_fin_4', name: t('投资研究', 'Research an investment'), desc: t('研究一只股票或基金', 'Research one stock or fund'), cat: 'finance', diff: 'hard', xp: 45, gold: 14, type: 'daily', repeatable: true },
  { id: 'sys_fin_5', name: t('制定预算', 'Set a budget'), desc: t('规划本周的开支预算', 'Plan this week\'s budget'), cat: 'finance', diff: 'medium', xp: 25, gold: 8, type: 'weekly', repeatable: true },
  { id: 'sys_mind_1', name: t('感恩日记', 'Gratitude journal'), desc: t('写下今天值得感恩的3件事', 'Write 3 things you\'re grateful for'), cat: 'mindset', time: 'pm', diff: 'easy', xp: 20, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_mind_2', name: t('正念呼吸', 'Mindful breathing'), desc: t('进行10分钟正念呼吸练习', 'Do a 10-minute mindful breathing session'), cat: 'mindset', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_mind_3', name: t('积极肯定', 'Positive affirmations'), desc: t('对着镜子做3分钟积极自我肯定', 'Say 3 minutes of kind affirmations in the mirror'), cat: 'mindset', time: 'am', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_mind_4', name: t('情绪记录', 'Mood check-in'), desc: t('记录今天的情绪变化和分析', 'Note today\'s mood shifts and why'), cat: 'mindset', time: 'pm', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_mind_5', name: t('独处时间', 'Me-time'), desc: t('给自己30分钟完全独处的时间', 'Take 30 minutes of fully solo time'), cat: 'mindset', diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_mind_6', name: t('数字排毒', 'Digital detox'), desc: t('今天至少1小时远离电子设备', 'At least 1 hour screen-free today'), cat: 'mindset', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_create_1', name: t('自由写作', 'Free writing'), desc: t('自由写作20分钟，不设主题', 'Free-write for 20 minutes, no topic'), cat: 'creation', diff: 'medium', xp: 35, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_create_2', name: t('创意素描', 'Creative sketch'), desc: t('画一幅画或速写15分钟', 'Draw or sketch for 15 minutes'), cat: 'creation', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_create_3', name: t('拍一张好照片', 'Take a great photo'), desc: t('用手机拍出满意的照片', 'Snap a photo you love'), cat: 'creation', diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_create_4', name: t('制作视频', 'Make a video'), desc: t('剪辑或制作一个短视频', 'Edit or make a short video'), cat: 'creation', diff: 'hard', xp: 50, gold: 15, type: 'weekly', repeatable: true },
  { id: 'sys_create_5', name: t('写一首诗', 'Write a poem'), desc: t('创作一首原创诗歌', 'Write an original poem'), cat: 'creation', diff: 'medium', xp: 30, gold: 10, type: 'weekly', repeatable: true },
  { id: 'sys_create_6', name: t('学习音乐', 'Practice music'), desc: t('练习乐器或学习乐理知识', 'Practice an instrument or music theory'), cat: 'creation', diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_rest_1', name: t('允许自己放空20分钟', 'Zone out for 20 minutes'), desc: t('什么目标都不用达成，单纯休息放松', 'No goals — just rest and recharge'), cat: 'mindset', diff: 'easy', xp: 12, gold: 4, type: 'daily', repeatable: true },
  { id: 'sys_rest_2', name: t('自我同情对话', 'Self-compassion talk'), desc: t('对自己说一句温柔的话，接纳当下状态', 'Say one kind thing and accept how you are'), cat: 'mindset', diff: 'easy', xp: 10, gold: 3, type: 'daily', repeatable: true },
  { id: 'sys_rest_3', name: t('优先恢复睡眠', 'Sleep first'), desc: t('把睡觉当做今天最重要的事情', 'Make sleep today\'s most important thing'), cat: 'health', time: 'pm', diff: 'medium', xp: 22, gold: 7, type: 'daily', repeatable: true },
  { id: 'sys_rest_4', name: t('远离压力源片刻', 'Step away for a bit'), desc: t('短暂离开让你焦虑的事物，喘一口气', 'Step back from what stresses you and breathe'), cat: 'mindset', diff: 'easy', xp: 14, gold: 4, type: 'daily', repeatable: true },

  // —— 普适成长任务(全年龄定向, 见 age/tags) ——
  { id: 'sys_fam_1', name: t('共读绘本15分钟', 'Read a storybook together'), desc: t('和孩子一起读完一本绘本', 'Finish a picture book with your kid'), cat: 'social', age: [22, 60], tags: ['family', 'social'], diff: 'easy', xp: 20, gold: 6, type: 'daily', repeatable: true },
  { id: 'sys_fam_2', name: t('陪孩子搭积木或画画', 'Build or draw with your kid'), desc: t('放下手机，陪孩子玩一次创造游戏', 'Phone down, creative play with your kid'), cat: 'creation', age: [22, 60], tags: ['family', 'creation'], diff: 'easy', xp: 20, gold: 6, type: 'daily', repeatable: true },
  { id: 'sys_fam_3', name: t('教孩子一件你会的事', 'Teach a kid a skill'), desc: t('把你擅长的事讲给下一代听', 'Pass what you know to the next generation'), cat: 'learning', age: [20, 70], tags: ['family', 'learning'], diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_fam_4', name: t('为家人做一顿饭', 'Cook for your family'), desc: t('认真做一餐，端给在乎的人', 'Cook a real meal for someone you love'), cat: 'social', age: [16, 120], tags: ['cooking', 'family'], diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_fam_5', name: t('给家人打个电话', 'Call a family member'), desc: t('聊聊今天，不问也行', 'Talk about today — no big questions needed'), cat: 'social', age: [6, 120], tags: ['family', 'social'], diff: 'easy', xp: 15, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_fam_6', name: t('无屏幕家庭时光', 'Screen-free family time'), desc: t('和家人共度一段不碰手机的时光', 'Phone-free time with your family'), cat: 'social', age: [16, 120], tags: ['family', 'mindset'], diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
  { id: 'sys_civ_1', name: t('帮陌生人一个小忙', 'Help a stranger'), desc: t('顺手之劳，也是公民肌肉', 'A small favor keeps kindness strong'), cat: 'social', age: [10, 120], tags: ['social', 'explore'], diff: 'easy', xp: 20, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_civ_2', name: t('捐赠一件闲置', 'Donate something'), desc: t('你的旧物是别人的刚需', 'Your spare stuff is someone\'s treasure'), cat: 'social', age: [10, 120], tags: ['social', 'explore'], diff: 'easy', xp: 20, gold: 5, type: 'daily', repeatable: true },
  { id: 'sys_civ_3', name: t('参加一次志愿活动', 'Volunteer somewhere'), desc: t('把时间捐给更大的事', 'Give your time to a bigger cause'), cat: 'social', age: [14, 120], tags: ['social', 'explore'], diff: 'hard', xp: 40, gold: 15, type: 'daily', repeatable: true },
  { id: 'sys_exp_1', name: t('尝试一个全新领域', 'Try a brand-new field'), desc: t('读/看/玩一个从未接触过的主题', 'Read, watch or play a topic new to you'), cat: 'learning', age: [10, 120], tags: ['explore', 'learning'], diff: 'medium', xp: 30, gold: 10, type: 'daily', repeatable: true },
  { id: 'sys_exp_2', name: t('向人请教一个问题', 'Ask a question'), desc: t('不懂就问，是最快的进化', 'Asking is the fastest way to level up'), cat: 'learning', age: [6, 120], tags: ['learning', 'social'], diff: 'easy', xp: 20, gold: 6, type: 'daily', repeatable: true },
  { id: 'sys_exp_3', name: t('做一次「如果我来做」推想', '"If I did it" thought experiment'), desc: t('看到任何事，推演一遍自己的方案', 'See how it works — then sketch your own plan'), cat: 'mindset', age: [12, 120], tags: ['learning', 'mindset'], diff: 'medium', xp: 25, gold: 8, type: 'daily', repeatable: true },
];

export const BADGES = [
  { id: 'first_task', name: t('初次冒险', 'First Steps'), icon: '🌟', desc: t('完成第一个任务', 'Complete your first task'), req: t('完成任意任务1次', 'Complete any task once'), check: d => d.totalCompleted >= 1, story: t('第一次点击「完成」，故事从这里开始。', 'Your first "Done" click — where the story starts.'), prog: d => [d.totalCompleted, 1], },
  { id: 'ten_tasks', name: t('初露锋芒', 'Making Waves'), icon: '⚡', desc: t('完成10个任务', 'Complete 10 tasks'), req: t('累计完成任务10次', 'Complete 10 tasks in total'), check: d => d.totalCompleted >= 10, story: t('十次完成，不是运气，是十次都选择了去做。', 'Ten done isn\'t luck — it\'s ten times you showed up.'), prog: d => [d.totalCompleted, 10], },
  { id: 'fifty_tasks', name: t('身经百战', 'Battle-Tested'), icon: '🗡️', desc: t('完成50个任务', 'Complete 50 tasks'), req: t('累计完成任务50次', 'Complete 50 tasks in total'), check: d => d.totalCompleted >= 50, story: t('50 次之后，习惯已经开始替你发力。', 'After 50 reps, habits start pulling their weight.'), prog: d => [d.totalCompleted, 50], },
  { id: 'hundred_tasks', name: t('传奇勇士', 'Legendary Warrior'), icon: '👑', desc: t('完成100个任务', 'Complete 100 tasks'), req: t('累计完成任务100次', 'Complete 100 tasks in total'), check: d => d.totalCompleted >= 100, story: t('100 次。回头看看，你已经走了很远。', '100 done. Look how far you\'ve come.'), prog: d => [d.totalCompleted, 100], },
  { id: 'five_hundred', name: t('不朽传说', 'Immortal Legend'), icon: '🏆', desc: t('完成500个任务', 'Complete 500 tasks'), req: t('累计完成任务500次', 'Complete 500 tasks in total'), check: d => d.totalCompleted >= 500, story: t('500 次完成，这份记录本身就是说服力。', '500 done — the record speaks for itself.'), prog: d => [d.totalCompleted, 500], },
  { id: 'thousand_tasks', name: t('永恒之星', 'Eternal Star'), icon: '💫', desc: t('完成1000个任务', 'Complete 1000 tasks'), req: t('累计完成任务1000次', 'Complete 1000 tasks in total'), check: d => d.totalCompleted >= 1000, story: t('四位数。这已经不是坚持，是生活方式。', 'Four digits. Not willpower — a lifestyle.'), prog: d => [d.totalCompleted, 1000], },
  { id: 'streak_7', name: t('一周达人', 'Week Warrior'), icon: '🔥', desc: t('连续打卡7天', '7-day streak'), req: t('连续打卡7天', '7-day streak'), check: d => d.streak >= 7, story: t('七天，把「想」变成了「做」。', 'Seven days — from thinking to doing.'), prog: d => [d.streak, 7], },
  { id: 'streak_30', name: t('月之守护者', 'Month Guardian'), icon: '🌙', desc: t('连续打卡30天', '30-day streak'), req: t('连续打卡30天', '30-day streak'), check: d => d.streak >= 30, story: t('整整一个月，你守住了和自己的约定。', 'A whole month of keeping your promise to yourself.'), prog: d => [d.streak, 30], },
  { id: 'streak_100', name: t('百日修行', 'Century Streak'), icon: '☀️', desc: t('连续打卡100天', '100-day streak'), req: t('连续打卡100天', '100-day streak'), check: d => d.streak >= 100, story: t('一百天不间断。大多数人做不到，你做到了。', '100 days straight. Most people can\'t — you did.'), prog: d => [d.streak, 100], },
  { id: 'level_5', name: t('崭露头角', 'Rising Star'), icon: '🌱', desc: t('达到5级', 'Reach level 5'), req: t('角色等级达到5级', 'Reach character level 5'), check: d => d.level >= 5, story: t('5 级，起步稳。', 'Level 5 — steady off the line.'), prog: d => [d.level, 5], },
  { id: 'level_10', name: t('小有所成', 'On a Roll'), icon: '🌿', desc: t('达到10级', 'Reach level 10'), req: t('角色等级达到10级', 'Reach character level 10'), check: d => d.level >= 10, story: t('10 级，成长已经肉眼可见。', 'Level 10 — growth you can see.'), prog: d => [d.level, 10], },
  { id: 'level_25', name: t('中流砥柱', 'Veteran'), icon: '🌳', desc: t('达到25级', 'Reach level 25'), req: t('角色等级达到25级', 'Reach character level 25'), check: d => d.level >= 25, story: t('25 级，你已是自己故事里的中坚力量。', 'Level 25 — your story runs on you now.'), prog: d => [d.level, 25], },
  { id: 'level_50', name: t('行业大师', 'Grandmaster'), icon: '🏔️', desc: t('达到50级', 'Reach level 50'), req: t('角色等级达到50级', 'Reach character level 50'), check: d => d.level >= 50, story: t('50 级，时间和重复给出了答案。', 'Level 50 — time and reps gave the answer.'), prog: d => [d.level, 50], },
  { id: 'level_100', name: t('传说之境', 'Legend Status'), icon: '🌌', desc: t('达到100级', 'Reach level 100'), req: t('角色等级达到100级', 'Reach character level 100'), check: d => d.level >= 100, story: t('100 级，这个等级本身就是传奇。', 'Level 100 — the number alone is legend.'), prog: d => [d.level, 100], },
  { id: 'health_master', name: t('健康达人', 'Health Hero'), icon: '💚', desc: t('完成50个健康任务', 'Complete 50 Health tasks'), req: t('完成健康类任务50次', 'Complete 50 Health tasks in total'), check: d => d.catCompleted.health >= 50, story: t('50 次健康任务，身体会记得你为它做的一切。', '50 health tasks — your body remembers it all.'), prog: d => [d.catCompleted.health, 50], },
  { id: 'learning_master', name: t('博学之士', 'Polymath'), icon: '💙', desc: t('完成50个学习任务', 'Complete 50 Learning tasks'), req: t('完成学习类任务50次', 'Complete 50 Learning tasks in total'), check: d => d.catCompleted.learning >= 50, story: t('读过的每一页都算数，这是第 50 次证明。', 'Every page counts — proof no. 50.'), prog: d => [d.catCompleted.learning, 50], },
  { id: 'efficiency_master', name: t('效率大师', 'Productivity Pro'), icon: '💛', desc: t('完成50个效率任务', 'Complete 50 Productivity tasks'), req: t('完成效率类任务50次', 'Complete 50 Productivity tasks in total'), check: d => d.catCompleted.efficiency >= 50, story: t('50 次专注，时间在你手里开始变多。', '50 focus runs — time starts stretching for you.'), prog: d => [d.catCompleted.efficiency, 50], },
  { id: 'social_master', name: t('社交达人', 'Social Butterfly'), icon: '💗', desc: t('完成50个社交任务', 'Complete 50 Social tasks'), req: t('完成社交类任务50次', 'Complete 50 Social tasks in total'), check: d => d.catCompleted.social >= 50, story: t('50 次主动连接，你让身边的人更有温度。', '50 hellos sent — people are warmer around you.'), prog: d => [d.catCompleted.social, 50], },
  { id: 'finance_master', name: t('理财专家', 'Money Master'), icon: '💜', desc: t('完成50个财务任务', 'Complete 50 Finance tasks'), req: t('完成财务类任务50次', 'Complete 50 Finance tasks in total'), check: d => d.catCompleted.finance >= 50, story: t('50 次记账与规划，钱包和心态一起变稳。', '50 money check-ins — steadier wallet, steadier mind.'), prog: d => [d.catCompleted.finance, 50], },
  { id: 'mindset_master', name: t('心灵导师', 'Mind Mentor'), icon: '💠', desc: t('完成50个心态任务', 'Complete 50 Mindset tasks'), req: t('完成心态类任务50次', 'Complete 50 Mindset tasks in total'), check: d => d.catCompleted.mindset >= 50, story: t('50 次调整心态，你学会了和自己相处。', '50 mindset resets — you made peace with yourself.'), prog: d => [d.catCompleted.mindset, 50], },
  { id: 'creation_master', name: t('创意大师', 'Master Creator'), icon: '❤️', desc: t('完成50个创作任务', 'Complete 50 Creative tasks'), req: t('完成创作类任务50次', 'Complete 50 Creative tasks in total'), check: d => d.catCompleted.creation >= 50, story: t('50 次创作，你把想法变成了存在过的东西。', '50 creations — ideas that now exist in the world.'), prog: d => [d.catCompleted.creation, 50], },
  { id: 'gold_1000', name: t('小有积蓄', 'Coin Collector'), icon: '💰', desc: t('累计获得1000金币', 'Earn 1000 gold in total'), req: t('累计获得金币1000', 'Earn 1000 gold in total'), check: d => d.totalGold >= 1000, story: t('第一笔小财富，每一枚都来自真实行动。', 'Your first pile of gold — every coin earned in real life.'), prog: d => [d.totalGold, 1000], },
  { id: 'gold_10000', name: t('腰缠万贯', 'Treasure Hoarder'), icon: '💎', desc: t('累计获得10000金币', 'Earn 10000 gold in total'), req: t('累计获得金币10000', 'Earn 10000 gold in total'), check: d => d.totalGold >= 10000, story: t('四位数的金币，是坚持的复利。', 'Four figures of gold — persistence compounding.'), prog: d => [d.totalGold, 10000], },
  { id: 'attr_50', name: t('全能战士', 'All-Rounder'), icon: '⚔️', desc: t('总属性达到50', 'Attribute total hits 50'), req: t('所有属性总和达到50', 'Attribute total reaches 50'), check: d => ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0) >= 50, story: t('属性总分 50，能力在全面开花。', 'Attribute total 50 — blooming all over.'), prog: d => [ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0), 50], },
  { id: 'attr_100', name: t('传奇英雄', 'Legendary Hero'), icon: '🛡️', desc: t('总属性达到100', 'Attribute total hits 100'), req: t('所有属性总和达到100', 'Attribute total reaches 100'), check: d => ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0) >= 100, story: t('属性总分 100，六边形战士就是你。', 'Attribute total 100 — maxed on every stat!'), prog: d => [ATTRIBUTES.reduce((t, a) => t + attrValue(a.key, d), 0), 100], },
  { id: 'all_cats', name: t('全面发展', 'Well Rounded'), icon: '🌈', desc: t('所有分类都有完成记录', 'A completion in every category'), req: t('7个分类任务都至少完成1个', 'Finish 1+ task in all 7 categories'), check: d => { const cats = ['health', 'learning', 'efficiency', 'social', 'finance', 'mindset', 'creation']; return cats.every(c => d.catCompleted[c] >= 1); }, story: t('七个领域都有你的足迹，没有短板。', 'All 7 lands explored — no weak spots.'), prog: d => [['health','learning','efficiency','social','finance','mindset','creation'].filter(c => d.catCompleted[c] >= 1).length, 7], },
  { id: 'daily_streak_365', name: t('年度修行', 'Year Legend'), icon: '🎋', desc: t('连续打卡365天', '365-day streak'), req: t('连续打卡365天', '365-day streak'), check: d => d.streak >= 365, story: t('一年。这枚勋章值得挂在最显眼的位置。', 'A whole year. This badge belongs front and center.'), prog: d => [d.streak, 365], },
  { id: 'night_owl', name: t('夜猫子', 'Night Owl'), icon: '🦉', desc: t('在凌晨2点后完成一个任务', 'Complete a task after 2 AM'), req: t('凌晨2点后完成任务', 'Complete a task after 2 AM'), check: d => d.nightOwl, story: t('深夜的你也在前进——但也记得找时间休息。', 'Even at midnight you\'re moving — just don\'t forget to rest.'), },
  { id: 'early_bird', name: t('早起鸟儿', 'Early Bird'), icon: '🐦', desc: t('在早上6点前完成一个任务', 'Complete a task before 6 AM'), req: t('早上6点前完成任务', 'Complete a task before 6 AM'), check: d => d.earlyBird, story: t('天还没亮你就出发了，清晨属于你。', 'Off before dawn — the morning is yours.'), },
  { id: 'streak_break', name: t('重新开始', 'Fresh Start'), icon: '🔄', desc: t('在断签后重新开始打卡', 'Restart after a streak break'), req: t('断签后重新建立连续记录', 'Restart your streak after a break'), check: d => d.streakAfterBreak, story: t('断签不丢人，重新开始才是真本事。', 'A broken streak isn\'t shame — restarting is the real power-up.'), },
  { id: 'custom_creator', name: t('任务设计师', 'Task Designer'), icon: '🎨', desc: t('创建10个自定义任务', 'Create 10 custom tasks'), req: t('创建自定义任务10个', 'Create 10 custom tasks in total'), check: d => d.customCreated >= 10, story: t('10 个自定义任务，你开始为自己设计人生。', '10 custom tasks — you\'re designing your own game.'), prog: d => [d.customCreated, 10], },
  { id: 'xp_10000', name: t('经验达人', 'XP Champion'), icon: '✨', desc: t('累计获得10000经验值', 'Earn 10000 XP in total'), req: t('累计获得经验10000', 'Earn 10000 XP in total'), check: d => d.totalXP >= 10000, story: t('一万经验，全是行动的累积。', '10,000 XP — all piled up from doing.'), prog: d => [d.totalXP, 10000], },
  { id: 'xp_100000', name: t('经验大师', 'XP Master'), icon: '🌟', desc: t('累计获得100000经验值', 'Earn 100000 XP in total'), req: t('累计获得经验100000', 'Earn 100000 XP in total'), check: d => d.totalXP >= 100000, story: t('十万经验，这份图鉴以你为名。', '100,000 XP — this hall bears your name.'), prog: d => [d.totalXP, 100000], },
];

export const ATTRIBUTES = [
  { key: 'STR', name: t('力量', 'Strength'), icon: '💪', desc: t('代表体能和意志力，影响运动类任务加成', 'Fitness and grit — boosts Health task XP'), color: '#7fb069',
    skill: { name: t('体能', 'Fitness'), icon: '🏃', source: 'health' } },
  { key: 'INT', name: t('智力', 'Intelligence'), icon: '🧠', desc: t('代表学习和思考能力，影响学习类任务加成', 'Learning and thinking — boosts Learning task XP'), color: '#8fb8c9',
    skill: { name: t('阅读力', 'Reading'), icon: '📚', source: 'learning' } },
  { key: 'WIL', name: t('意志', 'Willpower'), icon: '🔥', desc: t('代表毅力和自律，影响每日坚持的成就感', 'Grit and discipline — powers your daily streak'), color: '#d9a441',
    skill: { name: t('自律', 'Discipline'), icon: '⏰', source: 'streak' } },
  { key: 'CHA', name: t('魅力', 'Charisma'), icon: '✨', desc: t('代表社交和表达能力，影响社交类任务加成', 'Social and expression — boosts Social task XP'), color: '#e8a598',
    skill: { name: t('沟通力', 'Communication'), icon: '💬', source: 'social' } },
  { key: 'FOC', name: t('专注', 'Focus'), icon: '🎯', desc: t('代表专注力和效率，影响效率类任务加成', 'Focus and efficiency — boosts Productivity task XP'), color: '#9b8ec4',
    skill: { name: t('专注力', 'Deep Focus'), icon: '🧘', source: 'efficiency' } },
  { key: 'CRE', name: t('创造力', 'Creativity'), icon: '🎨', desc: t('代表创新和艺术天赋，影响创作类任务加成', 'Originality and artistry — boosts Creative task XP'), color: '#c97b63',
    skill: { name: t('创造力', 'Creativity'), icon: '💡', source: 'creation' } },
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
    t('成长不是直线向上，波浪前进才是生活常态。', 'Growth moves in waves, not straight lines.'),
    t('每一小步都算数，不必追求一下子脱胎换骨。', 'Every small step counts — no overnight glow-up needed.'),
    t('今天的努力，不需要立刻看到回报。', 'Today\'s effort doesn\'t need an instant payoff.'),
    t('把目标放长远，不必苛责当下的自己。', 'Think long-term and cut today-you some slack.'),
    t('你不需要很有纪律才能开始，开始本身就是纪律。', 'You don\'t need discipline to start — starting is discipline.'),
    t('习惯的力量来自重复，不是来自热情。', 'Habits run on repetition, not motivation.'),
    t('比较是偷走快乐的贼，昨天的自己是唯一的对手。', 'Comparison steals joy — race only yesterday\'s you.'),
    t('先完成，再完美。粗糙的开始胜过精致的拖延。', 'Done before perfect. A rough start beats polished stalling.'),
    t('真正改变人生的，是那些不起眼的日常。', 'Tiny daily routines are what change lives.'),
    t('慢即是快，稳即是远。', 'Slow is smooth, steady goes far.'),
    t('做一件小事，好过计划十件大事。', 'One small deed beats ten grand plans.'),
    t('你现在的每一次坚持，都在给未来的自己存钱。', 'Every bit of grit now is savings for future you.'),
  ],
  lowEffort: [
    t('今天没有产出也没关系，照顾情绪同样重要。', 'A zero-output day is fine — feelings count too.'),
    t('允许自己放空，休息不是偷懒。', 'Rest is allowed — it\'s not laziness.'),
    t('状态起伏是人的本能，不必为此自责。', 'Ups and downs are human — no self-blame needed.'),
    t('放过自己，明天又是新的机会。', 'Let it go — tomorrow is a fresh start.'),
    t('种子在土里的时候，看起来也毫无动静。', 'A seed underground looks like nothing at all.'),
    t('低产出的日子，是在给下一次冲刺蓄力。', 'Slow days store power for the next sprint.'),
    t('今天只做一件事，也算向前挪了一步。', 'One thing done today still moves you forward.'),
    t('别用最好状态的标准，审判疲惫时的自己。', 'Don\'t judge tired-you by peak-you\'s standards.'),
  ],
  highStreak: [
    t('你已经坚持很久啦，记得给自己留休息空间。', 'You\'ve kept this up so long — leave room to rest.'),
    t('持续努力可贵，但不要透支自己。', 'Keep going — just don\'t burn out.'),
    t('别忘了，进步不需要一刻不停。', 'Progress doesn\'t have to be nonstop.'),
    t('连续打卡是奖励，不是枷锁。', 'Your streak is a gift, not a cage.'),
    t('走到这里，靠的不是意志，是你搭起来的系统。', 'You got here on systems, not just willpower.'),
    t('回头看看，你已经翻过了不少山。', 'Look back — you\'ve climbed a few mountains.'),
    t('保持的节奏比强度更重要，稳住就好。', 'Pace beats intensity — just hold the rhythm.'),
    t('得意时记得抬头，看看更远的目标。', 'When you\'re soaring, look up to farther peaks.'),
  ],
  afterBreak: [
    t('重新开始本身就是一件很勇敢的事。', 'Starting over is brave all by itself.'),
    t('过去的中断不代表一切归零，继续往前走就好。', 'Old breaks don\'t reset you — just keep walking.'),
    t('不必纠结已经过去的日子，把握当下。', 'Don\'t mourn lost days — own today.'),
    t('断掉的是记录，不是能力。', 'You lost a record, not your ability.'),
    t('回家的路一直都在，你只是绕了一段。', 'The road home never left — you just took a detour.'),
    t('跌倒的地方不是终点，是故事的另一章。', 'Where you fell isn\'t the end — it\'s another chapter.'),
    t('恢复期的你，比巅峰期的你更需要耐心。', 'In recovery, you deserve extra patience.'),
    t('能再次打开这个页面，就已经赢了昨天的犹豫。', 'Opening this page already beat yesterday\'s doubt.'),
  ],
};

// 宝箱奖励改为声明式数据（v3-2 用函数闭包，无法序列化/测试）
// apply.type: xp | petGrow | xpBoost | goldRefund | fixStreak | levelUp
// (attrPoint/allAttr 已退役: 属性由实践推导, 不可购买——旧存档出现时按无效果处理)
export const SHOP_CHESTS = [
  {
    id: 'chest_small', icon: '📦', name: t('初级宝箱', 'Common Chest'), cost: 50,
    desc: t('小额经验、金币、滋养零食', 'Small XP, gold, pet treats'), limitType: 'daily', limitCount: 3, isCustom: false,
    // v1.8.28: 奖池修复——62%概率返还≥50(不再必亏), w=权重
    rewards: [
      { title: t('经验+100', 'XP +100'), desc: t('获得100点经验值', 'Gain 100 XP'), w: 8, apply: { type: 'xp', amount: 100 } },
      { title: t('经验+200', 'XP +200'), desc: t('获得200点经验值', 'Gain 200 XP'), w: 4, apply: { type: 'xp', amount: 200 } },
      { title: t('经验+40', 'XP +40'), desc: t('获得40点经验值', 'Gain 40 XP'), w: 8, apply: { type: 'xp', amount: 40 } },
      { title: t('滋养零食', 'Pet Treat'), desc: t('宠物成长进度+1天, 早日破壳长大', 'Pet grows +1 day — hatching soon!'), w: 8, apply: { type: 'petGrow', amount: 1 } },
      { title: t('金币返还50', 'Gold Refund +50'), desc: t('返还50金币', 'Get 50 gold back'), w: 36, apply: { type: 'goldRefund', amount: 50 } },
      { title: t('金币返还65', 'Gold Refund +65'), desc: t('返还65金币', 'Get 65 gold back'), w: 18, apply: { type: 'goldRefund', amount: 65 } },
      { title: t('金币返还75', 'Gold Refund +75'), desc: t('返还75金币', 'Get 75 gold back'), w: 8, apply: { type: 'goldRefund', amount: 75 } },
      { title: t('金币返还40', 'Gold Refund +40'), desc: t('返还40金币', 'Get 40 gold back'), w: 10, apply: { type: 'goldRefund', amount: 40 } },
    ],
  },
  {
    id: 'chest_mid', icon: '🎁', name: t('中级宝箱', 'Silver Chest'), cost: 200,
    desc: t('丰厚经验，双倍经验卡，打卡修复', 'Great XP, Double XP Card, streak repair'), limitType: 'daily', limitCount: 2, isCustom: false,
    // v1.8.28: 加权随机——返还类常态, 大奖(双倍卡/断签修复/大额经验)加权压低但给保底兜底
    rewards: [
      { title: t('经验+400', 'XP +400'), desc: t('获得400点经验值', 'Gain 400 XP'), w: 10, pity: 1, apply: { type: 'xp', amount: 400 } },
      { title: t('双倍经验卡', 'Double XP Card'), desc: t('下一个完成的任务经验翻倍', 'Your next completed task earns double XP'), w: 6, pity: 1, apply: { type: 'xpBoost', amount: 1 } },
      { title: t('断签修复', 'Streak Repair'), desc: t('修复一次断签，恢复连续天数', 'Repair one missed day, restore your streak'), w: 4, pity: 1, apply: { type: 'fixStreak' } },
      { title: t('金币返还100', 'Gold Refund +100'), desc: t('返还100金币', 'Get 100 gold back'), w: 22, apply: { type: 'goldRefund', amount: 100 } },
      { title: t('金币返还130', 'Gold Refund +130'), desc: t('返还130金币', 'Get 130 gold back'), w: 22, apply: { type: 'goldRefund', amount: 130 } },
      { title: t('金币返还120', 'Gold Refund +120'), desc: t('返还120金币', 'Get 120 gold back'), w: 16, apply: { type: 'goldRefund', amount: 120 } },
      { title: t('金币返还180', 'Gold Refund +180'), desc: t('返还180金币', 'Get 180 gold back'), w: 8, apply: { type: 'goldRefund', amount: 180 } },
      { title: t('金币返还150', 'Gold Refund +150'), desc: t('返还150金币', 'Get 150 gold back'), w: 12, apply: { type: 'goldRefund', amount: 150 } },
    ],
  },
  {
    id: 'chest_rare', icon: '💎', name: t('稀有宝箱', 'Rare Chest'), cost: 800,
    desc: t('大量经验，成长加速，双倍经验', 'Big XP, growth boost, double XP'), limitType: 'daily', limitCount: 1, isCustom: false,
    // v1.8.28: 稀有箱返还常态, 大奖(零食×2/双倍卡×2/大额经验)加权压低, 连续3次没中奖第3次必给高价值
    rewards: [
      { title: t('经验+1000', 'XP +1000'), desc: t('获得1000经验值', 'Gain 1000 XP'), w: 8, pity: 1, apply: { type: 'xp', amount: 1000 } },
      { title: t('滋养零食×2', 'Pet Treat ×2'), desc: t('宠物成长进度+2天', 'Pet growth +2 days'), w: 6, pity: 1, apply: { type: 'petGrow', amount: 2 } },
      { title: t('双倍经验卡×2', 'Double XP Card ×2'), desc: t('接下来两个完成的任务经验翻倍', 'Your next 2 tasks earn double XP'), w: 6, pity: 1, apply: { type: 'xpBoost', amount: 2 } },
      { title: t('金币返还550', 'Gold Refund +550'), desc: t('返还550金币', 'Get 550 gold back'), w: 40, apply: { type: 'goldRefund', amount: 550 } },
      { title: t('金币返还750', 'Gold Refund +750'), desc: t('返还750金币', 'Get 750 gold back'), w: 40, apply: { type: 'goldRefund', amount: 750 } },
    ],
  },
  {
    id: 'chest_legend', icon: '👑', name: t('传说宝箱', 'Legendary Chest'), cost: 2000,
    desc: t('攒够金币就能开: 攒币的灯塔', 'A lighthouse to save gold toward'), limitType: 'cooldown', cooldownDays: 30, limitCount: 1, isCustom: false,
    // v1.8.28: 从"终身一次"改为30天冷却——攒币目标常驻, 不再一次即删
    rewards: [
      { title: t('经验+3000', 'XP +3000'), desc: t('获得3000点经验', 'Gain 3000 XP'), w: 20, pity: 1, apply: { type: 'xp', amount: 3000 } },
      { title: t('滋养零食×3', 'Pet Treat ×3'), desc: t('宠物成长进度+3天', 'Pet growth +3 days'), w: 15, pity: 1, apply: { type: 'petGrow', amount: 3 } },
      { title: t('双倍经验卡×3', 'Double XP Card ×3'), desc: t('接下来三个完成的任务经验翻倍', 'Your next 3 tasks earn double XP'), w: 15, pity: 1, apply: { type: 'xpBoost', amount: 3 } },
      { title: t('金币返还2050', 'Gold Refund +2050'), desc: t('返还2050金币', 'Get 2050 gold back'), w: 30, apply: { type: 'goldRefund', amount: 2050 } },
      { title: t('等级直接+1', 'Instant Level Up'), desc: t('角色等级提升1级', 'Skip straight up one level'), w: 20, pity: 1, apply: { type: 'levelUp' } },
    ],
  },
];

export const TIME_LABEL = { am: ['🌅', t('晨间', 'Morning')], noon: ['☀️', t('午间', 'Midday')], pm: ['🌙', t('晚间', 'Evening')] };
export const CAT_LABEL = { health: t('健康', 'Health'), learning: t('学习', 'Learning'), efficiency: t('效率', 'Productivity'), social: t('社交', 'Social'), finance: t('财务', 'Finance'), mindset: t('心态', 'Mindset'), creation: t('创作', 'Creative'), custom: t('自定义', 'Custom') };
export const CAT_ICON = { health: '💚', learning: '💙', efficiency: '💛', social: '💗', finance: '💜', mindset: '💠', creation: '❤️', custom: '🎯' };
export const DIFF_LABEL = { easy: t('简单', 'Easy'), medium: t('中等', 'Medium'), hard: t('困难', 'Hard'), legendary: t('传奇', 'Legendary') };
export const TYPE_LABEL = { once: t('一次性', 'One-time'), daily: t('每日', 'Daily'), weekly: t('每周', 'Weekly') };
