import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// 语言类型
export type Language = 'zh' | 'th';

// 翻译内容类型
export interface Translations {
  // 应用信息
  app: {
    title: string;
  };
  
  // 通用
  common: {
    confirm: string;
    cancel: string;
    submit: string;
    save: string;
    delete: string;
    edit: string;
    back: string;
    loading: string;
    error: string;
    success: string;
    warning: string;
    info: string;
    logout: string;
    login: string;
    register: string;
    username: string;
    password: string;
    balance: string;
    amount: string;
    status: string;
    time: string;
    operation: string;
    search: string;
    all: string;
    today: string;
    week: string;
    month: string;
    copy: string;
    copied: string;
    close: string;
    view: string;
    details: string;
    refreshing: string;
    currency: string;
  };
  
  // 登录注册
  auth: {
    loginTitle: string;
    registerTitle: string;
    loginSubtitle: string;
    registerSubtitle: string;
    usernameRequired: string;
    passwordRequired: string;
    passwordMinLength: string;
    confirmPassword: string;
    passwordMismatch: string;
    loginSuccess: string;
    registerSuccess: string;
    loginFailed: string;
    registerFailed: string;
    userExists: string;
    selectLanguage: string;
    rememberMe: string;
    forgotPassword: string;
    noAccount: string;
    hasAccount: string;
  };
  
  // 导航
  nav: {
    home: string;
    games: string;
    profile: string;
    recharge: string;
    withdraw: string;
    activity: string;
    customerService: string;
    onlineService: string;
    telegramService: string;
    electronicGames: string;
    fishingGames: string;
    miniGames: string;
  };
  
  // 游戏
  game: {
    pgGames: string;
    wgGames: string;
    hotGames: string;
    allGames: string;
    enterGame: string;
    gameLoading: string;
    gameMaintenance: string;
    balanceInsufficient: string;
    transferToGame: string;
    transferFromGame: string;
    gameBalance: string;
    platformBalance: string;
  };
  
  // 个人中心
  profile: {
    personalCenter: string;
    accountInfo: string;
    transactionHistory: string;
    securitySettings: string;
    languageSettings: string;
    changePassword: string;
    oldPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    passwordChanged: string;
    inviteCode: string;
    copyInviteCode: string;
    myTeam: string;
    teamMembers: string;
    todayRecharge: string;
    totalRecharge: string;
    todayWithdraw: string;
    totalWithdraw: string;
    balanceTransfer: string;
    transferIn: string;
    transferOut: string;
    transferAmount: string;
    transferSuccess: string;
    transferFailed: string;
  };
  
  // 充值提现
  finance: {
    recharge: string;
    withdraw: string;
    rechargeAmount: string;
    withdrawAmount: string;
    rechargeMethod: string;
    withdrawMethod: string;
    minRecharge: string;
    maxRecharge: string;
    minWithdraw: string;
    maxWithdraw: string;
    rechargeSuccess: string;
    withdrawSuccess: string;
    rechargeFailed: string;
    withdrawFailed: string;
    rechargeRecord: string;
    withdrawRecord: string;
    processing: string;
    completed: string;
    failed: string;
    pending: string;
    trc20Address: string;
    bankCard: string;
    bankCardNumber: string;
    bankName: string;
    accountName: string;
    copyAddress: string;
    rechargeInstruction: string;
    withdrawInstruction: string;
    rechargeDisabled: string;
    contactService: string;
    selectWithdrawMethod: string;
    invalidAddress: string;
    invalidBankInfo: string;
  };
  
  // 活动
  activity: {
    activityCenter: string;
    currentActivity: string;
    activityRules: string;
    participate: string;
    viewDetails: string;
    comingSoon: string;
    ended: string;
    ongoing: string;
  };
  
  // 错误提示
  errors: {
    networkError: string;
    serverError: string;
    unauthorized: string;
    forbidden: string;
    notFound: string;
    timeout: string;
    unknownError: string;
    tryAgain: string;
    contactSupport: string;
  };
  
  // 成功提示
  messages: {
    operationSuccess: string;
    saveSuccess: string;
    deleteSuccess: string;
    updateSuccess: string;
    copySuccess: string;
    submitSuccess: string;
  };
}

// 中文翻译
const zhTranslations: Translations = {
  app: {
    title: '大富豪娱乐',
  },
  
  common: {
    confirm: '确认',
    cancel: '取消',
    submit: '提交',
    save: '保存',
    delete: '删除',
    edit: '编辑',
    back: '返回',
    loading: '加载中...',
    error: '错误',
    success: '成功',
    warning: '警告',
    info: '提示',
    logout: '退出',
    login: '登录',
    register: '注册',
    username: '用户名',
    password: '密码',
    balance: '余额',
    amount: '金额',
    status: '状态',
    time: '时间',
    operation: '操作',
    search: '搜索',
    all: '全部',
    today: '今天',
    week: '本周',
    month: '本月',
    copy: '复制',
    copied: '已复制',
    close: '关闭',
    view: '查看',
    details: '详情',
    refreshing: '刷新中',
    refresh: '刷新',
    currency: '¥',
  },
  
  auth: {
    loginTitle: '用户登录',
    registerTitle: '用户注册',
    loginSubtitle: '欢迎回来',
    registerSubtitle: '创建新账户',
    usernameRequired: '请输入用户名',
    passwordRequired: '请输入密码',
    passwordMinLength: '密码至少6位',
    confirmPassword: '确认密码',
    passwordMismatch: '两次密码不一致',
    loginSuccess: '登录成功',
    registerSuccess: '注册成功',
    loginFailed: '登录失败',
    registerFailed: '注册失败',
    userExists: '用户名已存在',
    selectLanguage: '选择语言',
    rememberMe: '记住我',
    forgotPassword: '忘记密码？',
    noAccount: '还没有账号？',
    hasAccount: '已有账号？',
  },
  
  nav: {
    home: '首页',
    games: '游戏',
    profile: '个人中心',
    recharge: '充值',
    withdraw: '提现',
    activity: '活动',
    customerService: '客服',
    onlineService: '在线客服',
    telegramService: 'Telegram客服',
    electronicGames: '电子游戏',
    fishingGames: '捕鱼游戏',
    miniGames: '迷你游戏',
  },
  
  game: {
    pgGames: 'PG电子游戏',
    wgGames: 'WG捕鱼游戏',
    hotGames: '热门游戏',
    allGames: '全部游戏',
    enterGame: '进入游戏',
    gameLoading: '游戏加载中...',
    gameMaintenance: '游戏维护中',
    balanceInsufficient: '余额不足',
    transferToGame: '转入游戏',
    transferFromGame: '转出游戏',
    gameBalance: '游戏余额',
    platformBalance: '平台余额',
  },
  
  profile: {
    personalCenter: '个人中心',
    accountInfo: '账户信息',
    transactionHistory: '交易记录',
    securitySettings: '安全设置',
    languageSettings: '语言设置',
    changePassword: '修改密码',
    oldPassword: '原密码',
    newPassword: '新密码',
    confirmNewPassword: '确认新密码',
    passwordChanged: '密码修改成功',
    inviteCode: '邀请码',
    copyInviteCode: '复制邀请码',
    myTeam: '我的团队',
    teamMembers: '团队成员',
    todayRecharge: '今日充值',
    totalRecharge: '总充值',
    todayWithdraw: '今日提现',
    totalWithdraw: '总提现',
    balanceTransfer: '余额转账',
    transferIn: '转入平台',
    transferOut: '转出到游戏',
    transferAmount: '转账金额',
    transferSuccess: '转账成功',
    transferFailed: '转账失败',
  },
  
  finance: {
    recharge: '充值',
    withdraw: '提现',
    rechargeAmount: '充值金额',
    withdrawAmount: '提现金额',
    rechargeMethod: '充值方式',
    withdrawMethod: '提现方式',
    minRecharge: '最低充值',
    maxRecharge: '最高充值',
    minWithdraw: '最低提现',
    maxWithdraw: '最高提现',
    rechargeSuccess: '充值成功',
    withdrawSuccess: '提现成功',
    rechargeFailed: '充值失败',
    withdrawFailed: '提现失败',
    rechargeRecord: '充值记录',
    withdrawRecord: '提现记录',
    processing: '处理中',
    completed: '已完成',
    failed: '失败',
    pending: '待处理',
    trc20Address: 'TRC20地址',
    bankCard: '银行卡',
    bankCardNumber: '银行卡号',
    bankName: '开户银行',
    accountName: '开户姓名',
    copyAddress: '复制地址',
    rechargeInstruction: '请按照以下步骤完成充值',
    withdrawInstruction: '请填写提现信息',
    rechargeDisabled: '充值通道暂不可用，请联系在线客服或者您的游戏经理充值',
    contactService: '联系客服',
    selectWithdrawMethod: '选择提现方式',
    invalidAddress: '请输入有效的TRC20钱包地址',
    invalidBankInfo: '请填写完整的银行卡信息',
  },
  
  activity: {
    activityCenter: '活动中心',
    currentActivity: '当前活动',
    activityRules: '活动规则',
    participate: '立即参与',
    viewDetails: '查看详情',
    comingSoon: '即将开始',
    ended: '已结束',
    ongoing: '进行中',
  },
  
  errors: {
    networkError: '网络错误',
    serverError: '服务器错误',
    unauthorized: '未授权',
    forbidden: '禁止访问',
    notFound: '未找到',
    timeout: '请求超时',
    unknownError: '未知错误',
    tryAgain: '请重试',
    contactSupport: '请联系客服',
  },
  
  messages: {
    operationSuccess: '操作成功',
    saveSuccess: '保存成功',
    deleteSuccess: '删除成功',
    updateSuccess: '更新成功',
    copySuccess: '复制成功',
    submitSuccess: '提交成功',
  },
};

// 泰语翻译
const thTranslations: Translations = {
  app: {
    title: 'มหาเศรษฐีเกม',
  },
  
  common: {
    confirm: 'ยืนยัน',
    cancel: 'ยกเลิก',
    submit: 'ส่ง',
    save: 'บันทึก',
    delete: 'ลบ',
    edit: 'แก้ไข',
    back: 'กลับ',
    loading: 'กำลังโหลด...',
    error: 'ข้อผิดพลาด',
    success: 'สำเร็จ',
    warning: 'คำเตือน',
    info: 'ข้อมูล',
    logout: 'ออกจากระบบ',
    login: 'เข้าสู่ระบบ',
    register: 'สมัครสมาชิก',
    username: 'ชื่อผู้ใช้',
    password: 'รหัสผ่าน',
    balance: 'ยอดเงิน',
    amount: 'จำนวนเงิน',
    status: 'สถานะ',
    time: 'เวลา',
    operation: 'การดำเนินการ',
    search: 'ค้นหา',
    all: 'ทั้งหมด',
    today: 'วันนี้',
    week: 'สัปดาห์นี้',
    month: 'เดือนนี้',
    copy: 'คัดลอก',
    copied: 'คัดลอกแล้ว',
    close: 'ปิด',
    view: 'ดู',
    details: 'รายละเอียด',
    refreshing: 'กำลังรีเฟรช',
    refresh: 'รีเฟรช',
    currency: '฿',
  },
  
  auth: {
    loginTitle: 'เข้าสู่ระบบ',
    registerTitle: 'สมัครสมาชิก',
    loginSubtitle: 'ยินดีต้อนรับกลับมา',
    registerSubtitle: 'สร้างบัญชีใหม่',
    usernameRequired: 'กรุณากรอกชื่อผู้ใช้',
    passwordRequired: 'กรุณากรอกรหัสผ่าน',
    passwordMinLength: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    confirmPassword: 'ยืนยันรหัสผ่าน',
    passwordMismatch: 'รหัสผ่านไม่ตรงกัน',
    loginSuccess: 'เข้าสู่ระบบสำเร็จ',
    registerSuccess: 'สมัครสมาชิกสำเร็จ',
    loginFailed: 'เข้าสู่ระบบล้มเหลว',
    registerFailed: 'สมัครสมาชิกล้มเหลว',
    userExists: 'ชื่อผู้ใช้นี้มีอยู่แล้ว',
    selectLanguage: 'เลือกภาษา',
    rememberMe: 'จดจำฉัน',
    forgotPassword: 'ลืมรหัสผ่าน?',
    noAccount: 'ยังไม่มีบัญชี?',
    hasAccount: 'มีบัญชีแล้ว?',
  },
  
  nav: {
    home: 'หน้าแรก',
    games: 'เกม',
    profile: 'โปรไฟล์',
    recharge: 'เติมเงิน',
    withdraw: 'ถอนเงิน',
    activity: 'กิจกรรม',
    customerService: 'ฝ่ายบริการลูกค้า',
    onlineService: 'บริการออนไลน์',
    telegramService: 'บริการ Telegram',
    electronicGames: 'เกมอิเล็กทรอนิกส์',
    fishingGames: 'เกมตกปลา',
    miniGames: 'มินิเกม',
  },
  
  game: {
    pgGames: 'เกม PG',
    wgGames: 'เกมตกปลา WG',
    hotGames: 'เกมยอดนิยม',
    allGames: 'เกมทั้งหมด',
    enterGame: 'เข้าเกม',
    gameLoading: 'กำลังโหลดเกม...',
    gameMaintenance: 'เกมอยู่ระหว่างการบำรุงรักษา',
    balanceInsufficient: 'ยอดเงินไม่เพียงพอ',
    transferToGame: 'โอนเข้าเกม',
    transferFromGame: 'โอนออกจากเกม',
    gameBalance: 'ยอดเงินในเกม',
    platformBalance: 'ยอดเงินในแพลตฟอร์ม',
  },
  
  profile: {
    personalCenter: 'ศูนย์ส่วนตัว',
    accountInfo: 'ข้อมูลบัญชี',
    transactionHistory: 'ประวัติการทำรายการ',
    securitySettings: 'การตั้งค่าความปลอดภัย',
    languageSettings: 'การตั้งค่าภาษา',
    changePassword: 'เปลี่ยนรหัสผ่าน',
    oldPassword: 'รหัสผ่านเดิม',
    newPassword: 'รหัสผ่านใหม่',
    confirmNewPassword: 'ยืนยันรหัสผ่านใหม่',
    passwordChanged: 'เปลี่ยนรหัสผ่านสำเร็จ',
    inviteCode: 'รหัสเชิญ',
    copyInviteCode: 'คัดลอกรหัสเชิญ',
    myTeam: 'ทีมของฉัน',
    teamMembers: 'สมาชิกในทีม',
    todayRecharge: 'เติมเงินวันนี้',
    totalRecharge: 'เติมเงินทั้งหมด',
    todayWithdraw: 'ถอนเงินวันนี้',
    totalWithdraw: 'ถอนเงินทั้งหมด',
    balanceTransfer: 'โอนยอดเงิน',
    transferIn: 'โอนเข้าแพลตฟอร์ม',
    transferOut: 'โอนออกไปยังเกม',
    transferAmount: 'จำนวนเงินที่โอน',
    transferSuccess: 'โอนเงินสำเร็จ',
    transferFailed: 'โอนเงินล้มเหลว',
  },
  
  finance: {
    recharge: 'เติมเงิน',
    withdraw: 'ถอนเงิน',
    rechargeAmount: 'จำนวนเงินที่เติม',
    withdrawAmount: 'จำนวนเงินที่ถอน',
    rechargeMethod: 'วิธีการเติมเงิน',
    withdrawMethod: 'วิธีการถอนเงิน',
    minRecharge: 'เติมเงินขั้นต่ำ',
    maxRecharge: 'เติมเงินสูงสุด',
    minWithdraw: 'ถอนเงินขั้นต่ำ',
    maxWithdraw: 'ถอนเงินสูงสุด',
    rechargeSuccess: 'เติมเงินสำเร็จ',
    withdrawSuccess: 'ถอนเงินสำเร็จ',
    rechargeFailed: 'เติมเงินล้มเหลว',
    withdrawFailed: 'ถอนเงินล้มเหลว',
    rechargeRecord: 'บันทึกการเติมเงิน',
    withdrawRecord: 'บันทึกการถอนเงิน',
    processing: 'กำลังดำเนินการ',
    completed: 'เสร็จสิ้น',
    failed: 'ล้มเหลว',
    pending: 'รอดำเนินการ',
    trc20Address: 'ที่อยู่ TRC20',
    bankCard: 'บัตรธนาคาร',
    bankCardNumber: 'หมายเลขบัตร',
    bankName: 'ชื่อธนาคาร',
    accountName: 'ชื่อบัญชี',
    copyAddress: 'คัดลอกที่อยู่',
    rechargeInstruction: 'กรุณาทำตามขั้นตอนเพื่อเติมเงิน',
    withdrawInstruction: 'กรุณากรอกข้อมูลการถอนเงิน',
    rechargeDisabled: 'ช่องทางการเติมเงินไม่พร้อมใช้งานชั่วคราว กรุณาติดต่อฝ่ายบริการลูกค้าออนไลน์หรือผู้จัดการเกมของคุณ',
    contactService: 'ติดต่อฝ่ายบริการ',
    selectWithdrawMethod: 'เลือกวิธีการถอนเงิน',
    invalidAddress: 'กรุณากรอกที่อยู่กระเป๋า TRC20 ที่ถูกต้อง',
    invalidBankInfo: 'กรุณากรอกข้อมูลบัตรธนาคารให้ครบถ้วน',
  },
  
  activity: {
    activityCenter: 'ศูนย์กิจกรรม',
    currentActivity: 'กิจกรรมปัจจุบัน',
    activityRules: 'กฎกิจกรรม',
    participate: 'เข้าร่วมทันที',
    viewDetails: 'ดูรายละเอียด',
    comingSoon: 'เร็วๆ นี้',
    ended: 'สิ้นสุดแล้ว',
    ongoing: 'กำลังดำเนินการ',
  },
  
  errors: {
    networkError: 'ข้อผิดพลาดเครือข่าย',
    serverError: 'ข้อผิดพลาดเซิร์ฟเวอร์',
    unauthorized: 'ไม่ได้รับอนุญาต',
    forbidden: 'ห้ามเข้าถึง',
    notFound: 'ไม่พบ',
    timeout: 'หมดเวลาการร้องขอ',
    unknownError: 'ข้อผิดพลาดที่ไม่ทราบสาเหตุ',
    tryAgain: 'กรุณาลองอีกครั้ง',
    contactSupport: 'กรุณาติดต่อฝ่ายสนับสนุน',
  },
  
  messages: {
    operationSuccess: 'ดำเนินการสำเร็จ',
    saveSuccess: 'บันทึกสำเร็จ',
    deleteSuccess: 'ลบสำเร็จ',
    updateSuccess: 'อัปเดตสำเร็จ',
    copySuccess: 'คัดลอกสำเร็จ',
    submitSuccess: 'ส่งสำเร็จ',
  },
};

// 语言映射
const translations: Record<Language, Translations> = {
  zh: zhTranslations,
  th: thTranslations,
};

// Context
interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

// Provider
export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    // 从 localStorage 获取保存的语言设置
    const saved = localStorage.getItem('language');
    return (saved === 'zh' || saved === 'th') ? saved : 'zh';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('language', lang);
  };

  const value = {
    language,
    setLanguage,
    t: translations[language],
  };

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

// Hook
export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}

// 语言选项
export const languageOptions = [
  { value: 'zh', label: '中文', flag: '🇨🇳' },
  { value: 'th', label: 'ไทย', flag: '🇹🇭' },
];