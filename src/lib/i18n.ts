export const LANGS = [['en', 'English'], ['fa', 'فارسی'], ['ar', 'العربية'], ['fr', 'Français'], ['de', 'Deutsch'], ['zh', '中文']] as const
export type Lang = (typeof LANGS)[number][0]

// English text is the key. Order: fa, ar, fr, de, zh
const D: Record<string, [string, string, string, string, string]> = {
  'Show or hide the code editor (C)': ['نمایش یا پنهان کردن ویرایشگر کد (C)', 'إظهار أو إخفاء محرر الشيفرة (C)', 'Afficher ou masquer l’éditeur de code (C)', 'Code-Editor ein-/ausblenden (C)', '显示或隐藏代码编辑器 (C)'],
  'Building': ['ساختمان', 'المبنى', 'Bâtiment', 'Gebäude', '建筑'],
  'Whole building (B)': ['کل ساختمان (B)', 'المبنى كاملاً (B)', 'Bâtiment entier (B)', 'Ganzes Gebäude (B)', '整栋建筑 (B)'],
  'Needs two or more floors': ['حداقل دو طبقه لازم است', 'يتطلب طابقين أو أكثر', 'Il faut au moins deux étages', 'Mindestens zwei Geschosse nötig', '需要两层或以上'],
  'Single floor': ['یک طبقه', 'طابق واحد', 'Un seul étage', 'Einzelnes Geschoss', '单层'],
  'Level': ['طبقه', 'الطابق', 'Niveau', 'Ebene', '楼层'],
  'Dimensions and schedules (E)': ['اندازه‌ها و جدول‌ها (E)', 'الأبعاد والجداول (E)', 'Cotes et tableaux (E)', 'Maße und Listen (E)', '尺寸与明细表 (E)'],
  'Reset camera (R)': ['بازنشانی دوربین (R)', 'إعادة ضبط الكاميرا (R)', 'Réinitialiser la caméra (R)', 'Kamera zurücksetzen (R)', '重置视角 (R)'],
  'Export': ['خروجی', 'تصدير', 'Exporter', 'Exportieren', '导出'],
  'Full screen (F)': ['تمام صفحه (F)', 'ملء الشاشة (F)', 'Plein écran (F)', 'Vollbild (F)', '全屏 (F)'],
  'Exit full screen (Esc)': ['خروج از تمام صفحه (Esc)', 'الخروج من ملء الشاشة (Esc)', 'Quitter le plein écran (Esc)', 'Vollbild beenden (Esc)', '退出全屏 (Esc)'],
  'Floors': ['طبقات', 'الطوابق', 'Étages', 'Geschosse', '层数'],
  'Height': ['ارتفاع', 'الارتفاع', 'Hauteur', 'Höhe', '高度'],
  'No floors found': ['طبقه‌ای پیدا نشد', 'لم يتم العثور على طوابق', 'Aucun étage trouvé', 'Keine Geschosse gefunden', '未找到楼层'],
  'Load sample': ['بارگذاری نمونه', 'تحميل المثال', 'Charger l’exemple', 'Beispiel laden', '加载示例'],
  'Close editor': ['بستن ویرایشگر', 'إغلاق المحرر', 'Fermer l’éditeur', 'Editor schließen', '关闭编辑器'],
  'ArchLang source': ['کد ArchLang', 'شيفرة ArchLang', 'Source ArchLang', 'ArchLang-Quelltext', 'ArchLang 源代码'],
  'Paste this into an AI agent, then describe your building': ['این را در دستیار هوش مصنوعی بچسبانید و ساختمان خود را توصیف کنید', 'الصق هذا في مساعد ذكاء اصطناعي ثم صف مبناك', 'Collez ceci dans un agent IA puis décrivez votre bâtiment', 'In einen KI-Agenten einfügen und das Gebäude beschreiben', '粘贴到 AI 助手，然后描述你的建筑'],
  'Copy guide for AI agents': ['کپی راهنما برای هوش مصنوعی', 'نسخ الدليل لوكلاء الذكاء الاصطناعي', 'Copier le guide pour agents IA', 'Anleitung für KI-Agenten kopieren', '复制 AI 助手指南'],
  'Copied! Paste it into your AI agent': ['کپی شد! در دستیار خود بچسبانید', 'تم النسخ! الصقه في المساعد', 'Copié ! Collez-le dans votre agent IA', 'Kopiert! In den KI-Agenten einfügen', '已复制！请粘贴到 AI 助手'],
  'Add a plan block in the code editor, or load the sample.': ['در ویرایشگر کد یک بلوک plan اضافه کنید یا نمونه را بارگذاری کنید.', 'أضف كتلة plan في المحرر أو حمّل المثال.', 'Ajoutez un bloc plan dans l’éditeur ou chargez l’exemple.', 'Fügen Sie im Editor einen plan-Block ein oder laden Sie das Beispiel.', '请在编辑器中添加 plan 代码块，或加载示例。'],
  'Drag to orbit · right-drag to pan · scroll to zoom · F full screen': ['کشیدن: چرخش · راست‌کلیک و کشیدن: جابجایی · اسکرول: زوم · F تمام صفحه', 'اسحب للدوران · اسحب باليمين للتحريك · مرّر للتكبير · F ملء الشاشة', 'Glisser : orbite · clic droit : déplacer · molette : zoom · F plein écran', 'Ziehen: drehen · Rechtsziehen: verschieben · Scrollen: zoomen · F Vollbild', '拖动旋转 · 右键拖动平移 · 滚轮缩放 · F 全屏'],
  'click a floor to open it': ['برای باز کردن روی طبقه کلیک کنید', 'انقر على طابق لفتحه', 'cliquez sur un étage pour l’ouvrir', 'Geschoss anklicken zum Öffnen', '点击楼层打开'],
  'Close engineer panel': ['بستن پنل مهندسی', 'إغلاق لوحة المهندس', 'Fermer le panneau technique', 'Ingenieurbereich schließen', '关闭工程面板'],
  'Engineer mode needs at least one floor.': ['حالت مهندسی حداقل به یک طبقه نیاز دارد.', 'يتطلب وضع المهندس طابقاً واحداً على الأقل.', 'Le mode technique nécessite au moins un étage.', 'Der Ingenieurmodus braucht mindestens ein Geschoss.', '工程模式至少需要一层。'],
  'Dismiss': ['بستن', 'إغلاق', 'Ignorer', 'Schließen', '关闭'],
  'Language': ['زبان', 'اللغة', 'Langue', 'Sprache', '语言'],
  'PNG image': ['تصویر PNG', 'صورة PNG', 'Image PNG', 'PNG-Bild', 'PNG 图片'],
  'Current camera view': ['نمای فعلی دوربین', 'منظر الكاميرا الحالي', 'Vue actuelle', 'Aktuelle Ansicht', '当前视角'],
  'GLB 3D model': ['مدل سه‌بعدی GLB', 'نموذج GLB ثلاثي الأبعاد', 'Modèle 3D GLB', 'GLB-3D-Modell', 'GLB 三维模型'],
  'All floors': ['همه طبقات', 'كل الطوابق', 'Tous les étages', 'Alle Geschosse', '所有楼层'],
  'This floor': ['همین طبقه', 'هذا الطابق', 'Cet étage', 'Dieses Geschoss', '当前楼层'],
  'SVG plan': ['نقشه SVG', 'مخطط SVG', 'Plan SVG', 'SVG-Grundriss', 'SVG 平面图'],
  'SVG plans': ['نقشه‌های SVG', 'مخططات SVG', 'Plans SVG', 'SVG-Grundrisse', 'SVG 平面图集'],
  'Every floor': ['هر طبقه', 'كل طابق', 'Chaque étage', 'Jedes Geschoss', '每一层'],
  'JSON data': ['داده JSON', 'بيانات JSON', 'Données JSON', 'JSON-Daten', 'JSON 数据'],
  'Geometry and metrics': ['هندسه و مقادیر', 'الهندسة والقياسات', 'Géométrie et métriques', 'Geometrie und Kennzahlen', '几何与指标'],
  'CSV rooms': ['اتاق‌ها (CSV)', 'الغرف (CSV)', 'Pièces (CSV)', 'Räume (CSV)', '房间 CSV'],
  'Room schedule': ['جدول اتاق‌ها', 'جدول الغرف', 'Tableau des pièces', 'Raumbuch', '房间明细表'],
  'HTML 2D map': ['نقشه دوبعدی HTML', 'خريطة HTML ثنائية الأبعاد', 'Plan 2D HTML', '2D-Plan (HTML)', 'HTML 二维地图'],
  'Interactive page, all floors': ['صفحه تعاملی، همه طبقات', 'صفحة تفاعلية لكل الطوابق', 'Page interactive, tous les étages', 'Interaktive Seite, alle Geschosse', '交互页面，所有楼层'],
  'Engineering drawings': ['نقشه‌های مهندسی', 'الرسومات الهندسية', 'Plans techniques', 'Bauzeichnungen', '工程图纸'],
  'A3 sheets, print to PDF': ['برگه A3، چاپ به PDF', 'أوراق A3 للطباعة إلى PDF', 'Feuilles A3, impression PDF', 'A3-Blätter, als PDF drucken', 'A3 图纸，打印为 PDF'],
  '3D viewer (HTML)': ['نمایشگر سه‌بعدی (HTML)', 'عارض ثلاثي الأبعاد (HTML)', 'Visionneuse 3D (HTML)', '3D-Betrachter (HTML)', '三维查看器 (HTML)'],
  'Read-only copy of this view': ['نسخه فقط‌خواندنی همین نما', 'نسخة للقراءة فقط من هذا العرض', 'Copie en lecture seule de cette vue', 'Schreibgeschützte Kopie dieser Ansicht', '当前视图的只读副本'],
  'Level / elevation': ['طبقه / تراز', 'الطابق / المنسوب', 'Niveau / altitude', 'Ebene / Höhenlage', '楼层 / 标高'],
  'Plan units': ['واحد نقشه', 'وحدة المخطط', 'Unités du plan', 'Planeinheit', '图纸单位'],
  'Footprint': ['ابعاد زیربنا', 'أبعاد المسقط', 'Emprise', 'Grundfläche (Maße)', '占地尺寸'],
  'Gross area': ['مساحت ناخالص', 'المساحة الإجمالية', 'Surface brute', 'Bruttofläche', '总面积'],
  'Net room area': ['مساحت خالص اتاق‌ها', 'صافي مساحة الغرف', 'Surface nette', 'Nettoraumfläche', '房间净面积'],
  'Walls': ['دیوارها', 'الجدران', 'Murs', 'Wände', '墙体'],
  'Doors / windows': ['در / پنجره', 'الأبواب / النوافذ', 'Portes / fenêtres', 'Türen / Fenster', '门 / 窗'],
  'Glazing': ['سطح شیشه', 'الزجاج', 'Vitrage', 'Verglasung', '玻璃面积'],
  'Rooms': ['اتاق‌ها', 'الغرف', 'Pièces', 'Räume', '房间'],
  'Openings': ['بازشوها', 'الفتحات', 'Ouvertures', 'Öffnungen', '门窗洞口'],
  'Furniture': ['مبلمان', 'الأثاث', 'Mobilier', 'Möbel', '家具'],
  'id': ['شناسه', 'المعرّف', 'id', 'ID', '编号'],
  'size': ['اندازه', 'المقاس', 'dimensions', 'Größe', '尺寸'],
  'area m²': ['مساحت m²', 'المساحة m²', 'surface m²', 'Fläche m²', '面积 m²'],
  'kind': ['نوع', 'النوع', 'type', 'Art', '类型'],
  'length': ['طول', 'الطول', 'longueur', 'Länge', '长度'],
  'style': ['سبک', 'النمط', 'style', 'Stil', '样式'],
  'wall': ['دیوار', 'الجدار', 'mur', 'Wand', '墙'],
  'at': ['موقعیت', 'الموضع', 'position', 'Position', '位置'],
  'Door': ['در', 'باب', 'Porte', 'Tür', '门'],
  'Window': ['پنجره', 'نافذة', 'Fenêtre', 'Fenster', '窗'],
  'Wall': ['دیوار', 'جدار', 'Mur', 'Wand', '墙'],
  'sill': ['کف پنجره', 'العتبة', 'allège', 'Brüstung', '窗台'],
}

// Common building words, matched ignoring case. Order: fa, ar, fr, de, zh
const N: Record<string, [string, string, string, string, string]> = {
  'bed': ['تخت', 'سرير', 'Lit', 'Bett', '床'],
  'robe': ['کمد لباس', 'خزانة ملابس', 'Armoire', 'Kleiderschrank', '衣柜'],
  'wardrobe': ['کمد لباس', 'خزانة ملابس', 'Armoire', 'Kleiderschrank', '衣柜'],
  'sofa': ['مبل', 'أريكة', 'Canapé', 'Sofa', '沙发'],
  'table': ['میز', 'طاولة', 'Table', 'Tisch', '桌子'],
  'rug': ['فرش', 'سجادة', 'Tapis', 'Teppich', '地毯'],
  'fridge': ['یخچال', 'ثلاجة', 'Réfrigérateur', 'Kühlschrank', '冰箱'],
  'stove': ['اجاق گاز', 'موقد', 'Cuisinière', 'Herd', '炉灶'],
  'kitchen sink': ['سینک', 'حوض المطبخ', 'Évier', 'Spüle', '水槽'],
  'counter': ['کابینت', 'سطح عمل', 'Plan de travail', 'Arbeitsplatte', '操作台'],
  'shower': ['دوش', 'دش', 'Douche', 'Dusche', '淋浴'],
  'wc': ['توالت', 'مرحاض', 'WC', 'WC', '马桶'],
  'basin': ['روشویی', 'مغسلة', 'Lavabo', 'Waschbecken', '洗手盆'],
  'elevator': ['آسانسور', 'مصعد', 'Ascenseur', 'Aufzug', '电梯'],
  'lift': ['آسانسور', 'مصعد', 'Ascenseur', 'Aufzug', '电梯'],
  'stairs': ['راه‌پله', 'الدرج', 'Escalier', 'Treppe', '楼梯'],
  'box': ['جعبه', 'صندوق', 'Bloc', 'Block', '方块'],
  'living': ['نشیمن', 'غرفة المعيشة', 'Séjour', 'Wohnzimmer', '客厅'],
  'kitchen': ['آشپزخانه', 'المطبخ', 'Cuisine', 'Küche', '厨房'],
  'living / kitchen': ['نشیمن و آشپزخانه', 'المعيشة والمطبخ', 'Séjour / cuisine', 'Wohnküche', '客厅 / 厨房'],
  'bedroom': ['اتاق خواب', 'غرفة النوم', 'Chambre', 'Schlafzimmer', '卧室'],
  'bath': ['حمام', 'الحمام', 'Salle de bain', 'Bad', '浴室'],
  'wc / bath': ['سرویس و حمام', 'الحمام والمرحاض', 'WC / bain', 'WC / Bad', '卫浴'],
  'lobby': ['لابی', 'الردهة', 'Hall', 'Foyer', '大堂'],
  'lift lobby': ['لابی آسانسور', 'ردهة المصعد', 'Palier ascenseur', 'Aufzugsvorraum', '电梯厅'],
  'storage': ['انباری', 'المخزن', 'Rangement', 'Abstellraum', '储藏室'],
  'parking': ['پارکینگ', 'موقف السيارات', 'Parking', 'Stellplatz', '停车位'],
  'aisle': ['مسیر عبور', 'الممر', 'Allée', 'Fahrgasse', '通道'],
  'keeper living': ['نشیمن سرایدار', 'معيشة الحارس', 'Séjour du gardien', 'Hausmeister-Wohnzimmer', '管理员客厅'],
  'keeper bedroom': ['خواب سرایدار', 'غرفة نوم الحارس', 'Chambre du gardien', 'Hausmeister-Schlafzimmer', '管理员卧室'],
  'apartment': ['آپارتمان', 'شقة', 'Appartement', 'Wohnung', '公寓'],
  'ground': ['همکف', 'الأرضي', 'Rez-de-chaussée', 'Erdgeschoss', '首层'],
  'home': ['خانه', 'منزل', 'Maison', 'Haus', '住宅'],
  'exterior': ['خارجی', 'خارجي', 'extérieur', 'Außenwand', '外墙'],
  'partition': ['تیغه', 'قاطع', 'cloison', 'Trennwand', '隔墙'],
  'hinged': ['لولایی', 'مفصلي', 'battante', 'Drehtür', '平开'],
  'sliding': ['کشویی', 'منزلق', 'coulissante', 'Schiebetür', '推拉'],
  'pocket': ['کشویی توکار', 'منزلق داخل الجدار', 'à galandage', 'Taschentür', '隐藏推拉'],
  'window': ['پنجره', 'نافذة', 'fenêtre', 'Fenster', '窗'],
}

/** Translate a name from the model; a trailing number is kept, unknown names stay as written. */
export function tn(name: string): string {
  if (current === 'en') return name
  const [, base = name, n = ''] = name.match(/^(.*?)(\s+\d+)?$/) ?? []
  const row = N[base.toLowerCase().replace(/_/g, ' ')]
  return row ? row[['fa', 'ar', 'fr', 'de', 'zh'].indexOf(current)] + n : name
}

const isLang = (s: string): s is Lang => LANGS.some(([code]) => code === s)

export function initialLang(): Lang {
  let saved = ''
  try { saved = localStorage.getItem('lang') ?? '' } catch { /* storage blocked */ }
  const s = saved || navigator.language.slice(0, 2)
  return isLang(s) ? s : 'en'
}

let current: Lang = 'en'
export const setLang = (l: Lang) => { current = l }
export const t = (key: string): string => (current === 'en' ? key : D[key]?.[['fa', 'ar', 'fr', 'de', 'zh'].indexOf(current)] ?? key)
