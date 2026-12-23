import { hashPassword, newId } from './auth.js';
import { setDB, dbFilePath } from './store.js';
import { CATEGORIES, CONDITIONS, CITIES } from './moderation.js';

const t = (en, fr, ar) => ({ en, fr, ar });

function seedImage(url, index = 0) {
  return {
    url,
    authenticity: {
      status: 'verified',
      code: 'CAMERA_VERIFIED',
      label: 'camera_verified',
      score: 90 + (index % 8),
      format: 'jpeg',
      width: 1400,
      height: 933,
      cameraExif: true,
      signals: ['camera-exif'],
      checkedAt: new Date().toISOString(),
    },
  };
}

export function buildSeed() {
  const now = Date.now();
  const ago = (hours) => new Date(now - hours * 3600 * 1000).toISOString();
  const demoHash = hashPassword('demo1234');

  const users = [
    {
      id: 'u1',
      name: 'Amina Ben Salah',
      email: 'amina@diar.tn',
      passwordHash: demoHash,
      avatar: 'terracotta',
      city: 'tunis',
      rating: 4.9,
      reviewsCount: 38,
      joinedAt: ago(24 * 400),
      chatStrikes: 0,
      chatRestrictedUntil: null,
      termsAcceptedAt: ago(24 * 400),
    },
    {
      id: 'u2',
      name: 'Youssef Trabelsi',
      email: 'youssef@diar.tn',
      passwordHash: demoHash,
      avatar: 'forest',
      city: 'sousse',
      rating: 4.7,
      reviewsCount: 21,
      joinedAt: ago(24 * 290),
      chatStrikes: 0,
      chatRestrictedUntil: null,
      termsAcceptedAt: ago(24 * 290),
    },
    {
      id: 'u3',
      name: 'Salma Gharbi',
      email: 'salma@diar.tn',
      passwordHash: demoHash,
      avatar: 'gold',
      city: 'kairouan',
      rating: 4.8,
      reviewsCount: 27,
      joinedAt: ago(24 * 330),
      chatStrikes: 0,
      chatRestrictedUntil: null,
      termsAcceptedAt: ago(24 * 330),
    },
    {
      id: 'u4',
      name: 'Mehdi Khelifi',
      email: 'mehdi@diar.tn',
      passwordHash: demoHash,
      avatar: 'ocean',
      city: 'la_marsa',
      rating: 4.6,
      reviewsCount: 14,
      joinedAt: ago(24 * 210),
      chatStrikes: 0,
      chatRestrictedUntil: null,
      termsAcceptedAt: ago(24 * 210),
    },
    {
      id: 'u5',
      name: 'Ines Mansour',
      email: 'ines@diar.tn',
      passwordHash: demoHash,
      avatar: 'plum',
      city: 'nabeul',
      rating: 4.9,
      reviewsCount: 31,
      joinedAt: ago(24 * 365),
      chatStrikes: 0,
      chatRestrictedUntil: null,
      termsAcceptedAt: ago(24 * 365),
    },
  ];

  const rawListings = [
    {
      id: 'l1', sellerId: 'u1', category: 'sofa', price: 1250, condition: 'like_new', city: 'tunis',
      title: t('Emerald velvet 3-seater sofa', 'Canapé 3 places en velours émeraude', 'كنبة 3 أماكن مخملية بلون زمردي'),
      description: t(
        'Deep emerald velvet with solid wood legs and two bolster cushions. Barely used in a smoke-free, pet-free home — the fabric has no stains or tears and the cushions are still firm.',
        'Velours émeraude profond, pieds en bois massif et deux coussins boudins. Très peu utilisé dans une maison sans animaux ni fumée — le tissu est sans taches ni déchirures et les assises restent fermes.',
        'مخمل زمردي داكن مع أرجل من الخشب الصلب ووسادتين أسطوانيتين. استُخدمت قليلًا جدًا في منزل خالٍ من الحيوانات والدخان — القماش بلا بقع أو تمزقات والوسائد ما زالت متماسكة.',
      ),
      images: ['/images/sofa-olive.jpg'], hours: 48, views: 184,
      specs: { dimensions: '210 × 88 × 82 cm', material: t('Velvet, beech wood', 'Velours, bois de hêtre', 'مخمل، خشب الزان') },
    },
    {
      id: 'l2', sellerId: 'u3', category: 'sofa', price: 1090, condition: 'good', city: 'sousse',
      title: t('Rust linen 2-seater sofa', 'Canapé 2 places en lin rouille', 'كنبة مكانين من الكتان بلون صدئ'),
      description: t(
        'Warm rust linen-blend sofa with oak legs and removable zip covers. One small mark on the base, shown honestly in the photo; cushions are plump and very comfortable.',
        'Canapé chaleureux en mélange de lin couleur rouille, pieds en chêne et housses amovibles à fermeture éclair. Une petite marque sur la base, visible sur la photo ; les coussins sont moelleux et très confortables.',
        'كنبة دافئة من مزيج الكتان بلون صدئ مع أرجل من البلوط وأغطية قابلة للفك بسحّاب. توجد علامة صغيرة في القاعدة ظاهرة بصدق في الصورة؛ الوسائد ممتلئة ومريحة جدًا.',
      ),
      images: ['/images/sofa-boucle.jpg'], hours: 26, views: 142,
      specs: { dimensions: '160 × 90 × 85 cm', material: t('Linen blend, oak legs', 'Mélange lin, pieds en chêne', 'مزيج كتان، أرجل بلوط') },
    },
    {
      id: 'l3', sellerId: 'u4', category: 'sofa', price: 1150, condition: 'good', city: 'la_marsa',
      title: t('Grey tufted family sofa', 'Canapé familial gris capitonné', 'كنبة عائلية رمادية بتنجيد كلاسيكي'),
      description: t(
        'Generous three-seater with classic button tufting and deep seats. Recently professionally cleaned; a few light signs of use on the armrests. Cushions and two throw pillows included.',
        'Grand canapé 3 places au capitonnage classique et assises profondes. Récemment nettoyé par un professionnel ; quelques légers signes d’usage sur les accoudoirs. Coussins et deux coussins décoratifs inclus.',
        'كنبة واسعة بثلاثة أماكن بتنجيد كلاسيكي ومقاعد عميقة. نُظّفت مؤخرًا بشكل احترافي؛ توجد آثار استخدام خفيفة على المساند. الوسائد ووسادتان ديكوريتان مشمولتان.',
      ),
      images: ['/images/sofa-beige.jpg'], hours: 120, views: 203,
      specs: { dimensions: '230 × 95 × 90 cm', material: t('Woven fabric, solid frame', 'Tissu tissé, structure solide', 'قماش منسوج، هيكل صلب') },
    },
    {
      id: 'l4', sellerId: 'u4', category: 'bed', price: 1450, condition: 'like_new', city: 'la_marsa',
      title: t('Cream tufted bed with 2 nightstands', 'Lit capitonné crème avec 2 chevets', 'سرير كريمي منجد مع طاولتي نوم'),
      description: t(
        'Elegant tufted bed frame upholstered in cream linen, with two matching black nightstands with pearl details. Mattress not included. Dismantles easily for transport.',
        'Élégant lit capitonné recouvert de lin crème, accompagné de deux chevets noirs assortis aux détails perles. Matelas non inclus. Se démonte facilement pour le transport.',
        'سرير أنيق منجد بقطن كريمي مع طاولتي نوم سوداوين متطابقتين بتفاصيل لؤلؤية. المرتبة غير مشمولة. يمكن تفكيكه بسهولة للنقل.',
      ),
      images: ['/images/bed-oak.jpg'], hours: 75, views: 176,
      specs: { dimensions: '180 × 200 cm', material: t('Linen upholstery, solid frame', 'Revêtement en lin, cadre massif', 'تنجيد كتان، هيكل صلب') },
    },
    {
      id: 'l5', sellerId: 'u3', category: 'bed', price: 1250, condition: 'good', city: 'kairouan',
      title: t('White upholstered double bed', 'Lit double rembourré blanc', 'سرير مزدوج منجد باللون الأبيض'),
      description: t(
        'Soft white upholstered bed with a tall headboard and gold-tipped legs. The frame is solid with no squeaks. Includes two fluffy stools and the striped rug seen in the photo.',
        'Lit doux rembourré blanc avec tête de lit haute et pieds à embouts dorés. La structure est solide et sans grincement. Inclut deux petits poufs moelleux et le tapis rayé visible sur la photo.',
        'سرير أبيض منجد ناعم مع ظهر مرتفع وأرجل بأطراف ذهبية. الهيكل متين ولا يصدر صريرًا. يشمل مقعدين صغيرين ناعمين والسجادة المخططة الظاهرة في الصورة.',
      ),
      images: ['/images/bed-linen.jpg'], hours: 190, views: 149,
      specs: { dimensions: '160 × 200 cm', material: t('Linen, metal legs', 'Lin, pieds métalliques', 'كتان، أرجل معدنية') },
    },
    {
      id: 'l6', sellerId: 'u1', category: 'table', price: 780, condition: 'like_new', city: 'tunis',
      title: t('Dining table + 6 green velvet chairs', 'Table à manger + 6 chaises en velours vert', 'طاولة طعام مع 6 كراسي مخملية خضراء'),
      description: t(
        'Ceramic-top dining table with six forest-green velvet chairs and gold legs. Seats six comfortably and looks stunning in person. Selling because we are moving to a smaller apartment.',
        'Table à manger au plateau en céramique avec six chaises en velours vert forêt et pieds dorés. Six personnes s’y installent confortablement et l’ensemble est superbe en vrai. Vendu car nous déménageons dans un appartement plus petit.',
        'طاولة طعام بسطح سيراميك مع ستة كراسي مخملية بلون أخضر الغابة وأرجل ذهبية. تتسع لستة أشخاص براحة وتبدو رائعة على الطبيعة. نبيعها لأننا ننتقل إلى شقة أصغر.',
      ),
      images: ['/images/table-dining.jpg'], hours: 18, views: 231,
      specs: { dimensions: t('Table 180 × 90 cm', 'Table 180 × 90 cm', 'الطاولة 180 × 90 سم'), material: t('Ceramic top, velvet chairs', 'Plateau céramique, chaises en velours', 'سطح سيراميك، كراسي مخملية') },
    },
    {
      id: 'l7', sellerId: 'u2', category: 'table', price: 520, condition: 'good', city: 'sousse',
      title: t('Round white table with 2 chairs', 'Table ronde blanche avec 2 chaises', 'طاولة مستديرة بيضاء مع كرسيين'),
      description: t(
        'Compact round table with a glossy white top and beech legs, plus two matching shell chairs. Ideal for a small kitchen or balcony. Light scratches underneath, top is clean.',
        'Table ronde compacte au plateau blanc brillant et pieds en hêtre, avec deux chaises coques assorties. Idéale pour une petite cuisine ou un balcon. Légères rayures dessous, le plateau est propre.',
        'طاولة مستديرة عملية بسطح أبيض لامع وأرجل من الزان مع كرسيين متطابقين. مثالية لمطبخ صغير أو شرفة. خدوش خفيفة من الأسفل والسطح نظيف.',
      ),
      images: ['/images/table-marble.jpg'], hours: 100, views: 88,
      specs: { dimensions: 'Ø 100 cm, height 74 cm' },
    },
    {
      id: 'l8', sellerId: 'u5', category: 'chair', price: 360, condition: 'like_new', city: 'nabeul',
      title: t('Cream tufted accent chair', 'Fauteuil crapaud crème capitonné', 'كرسي استقبال كريمي منجد'),
      description: t(
        'A elegant accent chair in soft cream fabric with deep button tufting and sculpted white legs. A beautiful reading-corner piece; the seat is firm and the fabric is spotless.',
        'Un élégant fauteuil en tissu crème doux, capitonné et doté de pieds blancs sculptés. Une belle pièce pour un coin lecture ; l’assise est ferme et le tissu impeccable.',
        'كرسي استقبال أنيق بقماش كريمي ناعم وتنجيد عميق وأرجل بيضاء منحوتة. قطعة رائعة لزاوية القراءة؛ المقعد متماسك والقماش نظيف تمامًا.',
      ),
      images: ['/images/armchair.jpg'], hours: 150, views: 119,
      specs: { dimensions: '70 × 72 × 82 cm', material: t('Cotton blend, lacquered wood', 'Mélange coton, bois laqué', 'مزيج قطن، خشب مطلي') },
    },
    {
      id: 'l9', sellerId: 'u3', category: 'chair', price: 160, condition: 'good', city: 'kairouan',
      title: t('Solid beech bar stool', 'Tabouret de bar en hêtre massif', 'كرسي بار من خشب الزان الصلب'),
      description: t(
        'Sturdy solid beech bar stool with a hand hole and footrest. Light honey finish with a few minor marks on the legs. Very stable and perfect for a kitchen island.',
        'Tabouret de bar robuste en hêtre massif avec poignée et repose-pieds. Finition miel clair avec quelques petites marques sur les pieds. Très stable, parfait pour un îlot de cuisine.',
        'كرسي بار متين من خشب الزان الصلب مع فتحة يد ومسند للقدمين. لون عسلي فاتح مع بعض العلامات البسيطة على الأرجل. ثابت جدًا ومثالي لجزيرة المطبخ.',
      ),
      images: ['/images/chair-rattan.jpg'], hours: 30, views: 97,
      specs: { dimensions: '45 × 35 × 75 cm', material: t('Solid beech wood', 'Hêtre massif', 'خشب زان صلب') },
    },
    {
      id: 'l10', sellerId: 'u3', category: 'wardrobe', price: 1350, condition: 'good', city: 'kairouan',
      title: t('Hand-painted vintage armoire', 'Armoire vintage peinte à la main', 'خزانة عتيقة مرسومة يدويًا'),
      description: t(
        'Charming solid-wood armoire with hand-painted floral panels in sage green and warm wood tones. Four drawers, two doors and original brass handles. Some wear on the hinges, priced accordingly.',
        'Charmante armoire en bois massif aux panneaux floraux peints à la main, dans un camaïeu de vert sauge et de bois chaud. Quatre tiroirs, deux portes et poignées d’origine en laiton. Usure sur les charnières, prix ajusté en conséquence.',
        'خزانة ساحرة من الخشب الصلب بألواح مزخرفة بالورود مرسومة يدويًا بألوان أخضر الميرمية والخشب الدافئ. أربعة أدراج وبابان ومقابض نحاسية أصلية. يوجد بعض التآكل في المفصلات وقد روعي ذلك في السعر.',
      ),
      images: ['/images/wardrobe-vintage.jpg'], hours: 170, views: 167,
      specs: { dimensions: '120 × 60 × 200 cm', material: t('Solid wood, hand-painted', 'Bois massif, peint à la main', 'خشب صلب، مرسوم يدويًا') },
    },
    {
      id: 'l11', sellerId: 'u4', category: 'wardrobe', price: 940, condition: 'good', city: 'sousse',
      title: t('Oak open wardrobe with rail', 'Penderie ouverte en chêne avec tringle', 'خزانة مفتوحة من خشب البلوط بقضيب تعليق'),
      description: t(
        'Minimal oak-effect open wardrobe with a hanging rail, top shelf and side shelving. Bright and airy for a bedroom or entryway. Fully assembled; pickup only from Sousse.',
        'Penderie ouverte minimaliste en chêne avec tringle, étagère supérieure et étagères latérales. Lumineuse et aérée pour une chambre ou une entrée. Entièrement montée ; retrait uniquement à Sousse.',
        'خزانة مفتوحة بسيطة بلون البلوط مع قضيب تعليق ورف علوي وأرفف جانبية. مشرقة وعملية لغرفة النوم أو المدخل. مجمّعة بالكامل؛ الاستلام من سوسة فقط.',
      ),
      images: ['/images/wardrobe.jpg'], hours: 220, views: 73,
      specs: { dimensions: '150 × 60 × 210 cm', material: t('Oak veneer, metal rail', 'Placage chêne, tringle métal', 'قشرة بلوط، قضيب معدني') },
    },
    {
      id: 'l12', sellerId: 'u2', category: 'desk', price: 420, condition: 'like_new', city: 'sousse',
      title: t('Walnut writing desk with drawer', 'Bureau en noyer avec tiroir', 'مكتب كتابة من خشب الجوز مع درج'),
      description: t(
        'Compact walnut-finish writing desk with a slim drawer and cable slot. Warm wood grain and a matte protective finish. Perfect for a laptop and a reading lamp in a small home office.',
        'Bureau compact en finition noyer avec un tiroir fin et une passe-câble. Veinage chaud et finition mate protectrice. Parfait pour un ordinateur portable et une lampe dans un petit bureau.',
        'مكتب كتابة عملي بلمسة خشب الجوز مع درج رفيع وفتحة للكابلات. عروق خشبية دافئة ولمسة نهائية مطفية واقية. مثالي لحاسوب ومصباح قراءة في مكتب منزلي صغير.',
      ),
      images: ['/images/desk-walnut.jpg'], hours: 12, views: 61,
      specs: { dimensions: '120 × 60 × 75 cm', material: t('Walnut veneer', 'Placage noyer', 'قشرة جوز') },
    },
    {
      id: 'l13', sellerId: 'u2', category: 'desk', price: 290, condition: 'good', city: 'tunis',
      title: t('White trestle desk, 120 cm', 'Bureau blanc à tréteaux, 120 cm', 'مكتب أبيض بحوامل، 120 سم'),
      description: t(
        'Clean white trestle desk with a bottom shelf for books or a printer. A few light scuffs on the top from daily use. Sturdy, simple to move and easy to pair with any chair.',
        'Bureau blanc à tréteaux avec étagère inférieure pour livres ou imprimante. Quelques légères éraflures sur le plateau dues à l’usage quotidien. Solide, facile à déplacer et à assortir.',
        'مكتب أبيض بحوامل مع رف سفلي للكتب أو الطابعة. بعض الخدوش الخفيفة على السطح من الاستخدام اليومي. متين وسهل النقل ويناسب أي كرسي.',
      ),
      images: ['/images/desk-white.jpg'], hours: 80, views: 54,
      specs: { dimensions: '120 × 60 × 75 cm', material: t('Laminated wood, steel legs', 'Bois stratifié, pieds acier', 'خشب مصفح، أرجل فولاذية') },
    },
    {
      id: 'l14', sellerId: 'u5', category: 'fridge', price: 780, condition: 'good', city: 'nabeul',
      title: t('Retro teal refrigerator', 'Réfrigérateur rétro bleu canard', 'ثلاجة ريترو بلون أزرق مخضر'),
      description: t(
        'Stylish retro-style refrigerator in glossy teal with chrome handle. Cools evenly, no unusual noise, and was serviced last month. A statement piece for a retro or colourful kitchen.',
        'Réfrigérateur de style rétro en bleu canard brillant avec poignée chromée. Refroidit uniformément, sans bruit inhabituel, et a été entretenu le mois dernier. Une pièce forte pour une cuisine rétro ou colorée.',
        'ثلاجة أنيقة بأسلوب ريترو بلون أزرق مخضر لامع ومقبض كروم. تبرّد بشكل متساوٍ دون ضجيج غريب وتمت صيانتها الشهر الماضي. قطعة مميزة لمطبخ ريترو أو مليء بالألوان.',
      ),
      images: ['/images/fridge.jpg'], hours: 52, views: 158,
      specs: { dimensions: '145 × 60 × 65 cm', brand: 'Retro Series' },
    },
    {
      id: 'l15', sellerId: 'u3', category: 'cooker', price: 650, condition: 'good', city: 'kairouan',
      title: t('Stainless gas range & oven', 'Cuisinière gaz et four inox', 'طباخة غاز مع فرن من الستانلس ستيل'),
      description: t(
        'Five-burner stainless gas range with a spacious oven and rotisserie. All burners light quickly and the oven heats evenly. Includes two baking trays and the original grill rack.',
        'Cuisinière à gaz inox à cinq feux avec grand four et tournebroche. Tous les feux s’allument rapidement et le four chauffe uniformément. Inclut deux plaques de cuisson et la grille d’origine.',
        'طباخة غاز من الستانلس ستيل بخمسة عيون مع فرن واسع وشواية دوارة. جميع العيون تشتعل بسرعة والفرن يسخّن بشكل متساوٍ. تشمل صينيتي خبز والشبكة الأصلية.',
      ),
      images: ['/images/cooker.jpg'], hours: 125, views: 112,
      specs: { dimensions: '60 × 60 cm', brand: t('Stainless range', 'Gamme inox', 'طراز ستانلس') },
    },
    {
      id: 'l16', sellerId: 'u4', category: 'tv', price: 1150, condition: 'good', city: 'la_marsa',
      title: t('55″ 4K smart TV with console', 'TV 4K 55″ avec meuble', 'تلفاز ذكي 4K مقاس 55 بوصة مع طاولة'),
      description: t(
        'Crisp 4K smart TV with streaming apps built in, sold with the white media console shown. Remote and stand included; no dead pixels or scratches on the screen.',
        'TV intelligente 4K nette avec applications de streaming intégrées, vendue avec le meuble multimédia blanc visible. Télécommande et pied inclus ; aucun pixel mort ni rayure sur l’écran.',
        'تلفاز ذكي 4K بدقة ممتازة مع تطبيقات بث مدمجة، يُباع مع طاولة الوسائط البيضاء الظاهرة. جهاز التحكم والقاعدة مشمولان؛ لا توجد بكسلات تالفة أو خدوش على الشاشة.',
      ),
      images: ['/images/tv2.jpg'], hours: 96, views: 137,
      specs: { dimensions: '55 inches', brand: 'Sony' },
    },
    {
      id: 'l17', sellerId: 'u5', category: 'microwave', price: 240, condition: 'like_new', city: 'tunis',
      title: t('Retro cream microwave, 20L', 'Micro-ondes rétro crème, 20 L', 'ميكروويف ريترو كريمي، 20 لتر'),
      description: t(
        'Adorable retro microwave in cream with chrome dials and a 20L capacity. Heats quickly and evenly, interior is spotless. Looks brand new on a countertop and suits any vintage kitchen.',
        'Adorable micro-ondes rétro crème avec molettes chromées et capacité de 20 L. Chauffe vite et uniformément, l’intérieur est impeccable. Comme neuf sur un plan de travail, idéal pour une cuisine vintage.',
        'ميكروويف ريترو رائع بلون كريمي مع مقابض كروم وسعة 20 لترًا. يسخّن بسرعة وبشكل متساوٍ والداخل نظيف تمامًا. يبدو جديدًا على أي طاولة مطبخ ويناسب المطابخ الكلاسيكية.',
      ),
      images: ['/images/microwave.jpg'], hours: 28, views: 104,
      specs: { dimensions: '45 × 35 × 28 cm', brand: 'Daewoo' },
    },
    {
      id: 'l18', sellerId: 'u3', category: 'decor', price: 520, condition: 'good', city: 'kairouan',
      title: t('Beige & gold patterned rug 2×3m', 'Tapis beige et or à motifs 2×3 m', 'سجادة بيج وذهبية منقوشة 2×3 م'),
      description: t(
        'Large traditional rug in beige, gold and soft blue with fringed edges. Professionally washed, no odours, and only light wear along one edge. Adds instant warmth to a salon or bedroom.',
        'Grand tapis traditionnel beige, or et bleu doux avec franges. Lavé par un professionnel, sans odeurs, avec seulement une légère usure sur un bord. Apporte une chaleur immédiate à un salon ou une chambre.',
        'سجادة تقليدية كبيرة بلون بيج وذهبي وأزرق فاتح مع حواف من الخيوط. مغسولة احترافيًا وبلا روائح، مع تآكل خفيف فقط على أحد الأطراف. تضيف دفئًا فوريًا للصالون أو غرفة النوم.',
      ),
      images: ['/images/rug.jpg'], hours: 290, views: 95,
      specs: { dimensions: '200 × 300 cm', material: t('Wool blend', 'Mélange de laine', 'مزيج صوف') },
    },
    {
      id: 'l19', sellerId: 'u1', category: 'decor', price: 240, condition: 'like_new', city: 'tunis',
      title: t('Matte black arc floor lamp', 'Lampadaire arc noir mat', 'مصباح أرضي أسود مطفي بقوس'),
      description: t(
        'Minimal matte black floor lamp with an adjustable shade and weighted base. Gives a warm pool of light over a reading chair or sofa. Bulb included, cable in perfect condition.',
        'Lampadaire minimaliste noir mat avec abat-jour orientable et base lestée. Diffuse une lumière chaude au-dessus d’un fauteuil ou d’un canapé. Ampoule incluse, câble en parfait état.',
        'مصباح أرضي بسيط بلون أسود مطفي مع غطاء قابل للتوجيه وقاعدة ثقيلة. يمنح ضوءًا دافئًا فوق كرسي القراءة أو الكنبة. المصباح الكهربائي مشمول والكابل بحالة ممتازة.',
      ),
      images: ['/images/lamp.jpg'], hours: 22, views: 78,
      specs: { dimensions: 'Height 180 cm', material: t('Powder-coated steel', 'Acier thermolaqué', 'فولاذ مطلي بالبودرة') },
    },
    {
      id: 'l20', sellerId: 'u1', category: 'sofa', price: 1300, condition: 'like_new', city: 'tunis', status: 'sold', soldAt: ago(120),
      title: t('Beige modular sofa with chaise', 'Canapé modulable beige avec méridienne', 'كنبة بيج قابلة للتعديل مع امتداد'),
      description: t(
        'Generous modular sofa with a chaise longue, upholstered in warm beige weave. Sold to a lovely buyer from Sousse — thank you Diar community!',
        'Grand canapé modulable avec méridienne, revêtu d’un tissage beige chaleureux. Vendu à un acheteur charmant de Sousse — merci la communauté Diar !',
        'كنبة واسعة قابلة للتعديل مع امتداد، منجدة بنسيج بيج دافئ. بيعت لمشترٍ رائع من سوسة — شكرًا لمجتمع ديار!',
      ),
      images: ['/images/sofa-cream.jpg'], hours: 336, views: 302,
      specs: { dimensions: '280 × 170 cm', material: t('Woven fabric', 'Tissu tissé', 'قماش منسوج') },
    },
  ];

  const listings = rawListings.map((l, index) => ({
    id: l.id,
    sellerId: l.sellerId,
    category: l.category,
    title: l.title,
    description: l.description,
    price: l.price,
    condition: l.condition,
    city: l.city,
    specs: l.specs || {},
    images: l.images.map((url) => seedImage(url, index)),
    status: l.status || 'active',
    soldAt: l.soldAt || null,
    views: l.views || 0,
    createdAt: ago(l.hours),
    updatedAt: ago(l.hours),
    termsAcceptedAt: ago(l.hours),
  }));

  const listingById = Object.fromEntries(listings.map((l) => [l.id, l]));
  const dealPost = (id, listingId, authorId, hours, likes, extraBody) => ({
    id,
    authorId,
    type: 'deal',
    category: listingById[listingId].category,
    title: listingById[listingId].title,
    body: extraBody,
    listingId,
    images: listingById[listingId].images,
    likes,
    comments: [],
    createdAt: ago(hours),
  });

  const posts = [
    dealPost('p1', 'l1', 'u1', 40, ['u2', 'u3', 'u5'], t(
      'We are redecorating the salon, so this beauty is looking for a new living room. Spotless velvet, no pets and no smoking at home. Sensible offers welcome — pickup in Tunis this weekend.',
      'Nous refaisons le salon, alors cette merveille cherche un nouveau chez-elle. Velours impeccable, pas d’animaux ni de fumée à la maison. Les offres raisonnables sont bienvenues — retrait à Tunis ce week-end.',
      'نعيد ترتيب الصالون، لذا هذه التحفة تبحث عن غرفة معيشة جديدة. المخمل نظيف تمامًا، لا حيوانات ولا تدخين في المنزل. نرحب بالعروض المعقولة — الاستلام في تونس هذا الأسبوع.',
    )),
    dealPost('p2', 'l6', 'u1', 16, ['u2', 'u4', 'u5'], t(
      'Dining set for six looking for a new family. Table + six green velvet chairs, all in near-new condition. Selling because we are moving to a smaller place — come see it before it goes!',
      'Ensemble repas pour six personnes cherche une nouvelle famille. Table + six chaises en velours vert, état quasi neuf. Vendu car nous déménageons plus petit — venez le voir avant qu’il ne parte !',
      'طقم طعام لستة أشخاص يبحث عن عائلة جديدة. طاولة مع ستة كراسي مخملية خضراء بحالة شبه جديدة. نبيعه لأننا ننتقل إلى مكان أصغر — تعالوا لرؤيته قبل أن يُحجز!',
    )),
    dealPost('p3', 'l2', 'u3', 25, ['u1', 'u5'], t(
      'My rust linen sofa is looking for a new home. Super comfy, removable covers, one tiny mark on the base. A steal at this price — message me if you want more photos!',
      'Mon canapé en lin rouille cherche un nouveau foyer. Très confortable, housses amovibles, une toute petite marque sur la base. Une affaire à ce prix — écrivez-moi pour plus de photos !',
      'كنبتي الكتانية بلون صدئ تبحث عن منزل جديد. مريحة جدًا وأغطيتها قابلة للفك، مع علامة صغيرة جدًا في القاعدة. صفقة رائعة بهذا السعر — راسلوني لصور إضافية!',
    )),
    dealPost('p4', 'l9', 'u3', 27, ['u1'], t(
      'Solid beech bar stool, very sturdy and easy to move around. Perfect for a kitchen island or a small breakfast corner. First come, first served!',
      'Tabouret de bar en hêtre massif, très robuste et facile à déplacer. Parfait pour un îlot de cuisine ou un coin petit-déjeuner. Premier arrivé, premier servi !',
      'كرسي بار من خشب الزان الصلب، متين جدًا وسهل النقل. مثالي لجزيرة المطبخ أو زاوية فطور صغيرة. الأول يأخذها!',
    )),
    dealPost('p5', 'l4', 'u4', 70, ['u3', 'u5'], t(
      'Selling our guest-room bed with both nightstands. It has barely been slept on and looks gorgeous in person. Easy to dismantle and load into a van.',
      'Nous vendons le lit de la chambre d’amis avec ses deux chevets. Il a très peu servi et est superbe en vrai. Facile à démonter et à charger dans un utilitaire.',
      'نبيع سرير غرفة الضيوف مع طاولتي النوم. لم يُستخدم إلا قليلًا جدًا ويبدو رائعًا على الطبيعة. سهل التفكيك والتحميل في شاحنة صغيرة.',
    )),
    dealPost('p6', 'l14', 'u5', 46, ['u1', 'u2', 'u3'], t(
      'This retro teal fridge is full of character and works perfectly. Serviced last month, ready for a new kitchen. Delivery possible within Nabeul.',
      'Ce frigo rétro bleu canard a beaucoup de caractère et fonctionne parfaitement. Entretenu le mois dernier, prêt pour une nouvelle cuisine. Livraison possible dans Nabeul.',
      'هذه الثلاجة الريترو بلون أزرق مخضر مليئة بالشخصية وتعمل بشكل ممتاز. تمت صيانتها الشهر الماضي وجاهزة لمطبخ جديد. التوصيل ممكن داخل نابل.',
    )),
    dealPost('p7', 'l12', 'u2', 10, ['u1'], t(
      'Walnut writing desk in near-new condition. Slim drawer, cable slot, warm wood tone. Ideal for a compact home office — available for pickup in Sousse.',
      'Bureau en noyer quasi neuf. Tiroir fin, passe-câble, ton bois chaleureux. Idéal pour un petit bureau à domicile — disponible au retrait à Sousse.',
      'مكتب كتابة من خشب الجوز بحالة شبه جديدة. درج رفيع وفتحة كابلات ولون خشبي دافئ. مثالي لمكتب منزلي صغير — متاح للاستلام في سوسة.',
    )),
    dealPost('p8', 'l19', 'u1', 20, ['u5'], t(
      'Matte black arc lamp — minimal, warm and in perfect condition. Looks wonderful next to a reading chair. Bulb included, pickup in Tunis.',
      'Lampadaire arc noir mat — minimaliste, chaleureux et en parfait état. Superbe à côté d’un fauteuil de lecture. Ampoule incluse, retrait à Tunis.',
      'مصباح أرضي أسود مطفي بقوس — بسيط ودافئ وبحالة ممتازة. يبدو رائعًا بجانب كرسي القراءة. المصباح مشمول والاستلام في تونس.',
    )),
    {
      id: 'p9', authorId: 'u3', type: 'question', category: 'wardrobe',
      title: t('How should I price my hand-painted armoire?', 'À quel prix estimer mon armoire peinte à la main ?', 'بكم أسعّر خزانتي المرسومة يدويًا؟'),
      body: t(
        'It’s solid wood with hand-painted floral panels and some wear on the hinges. I’ve seen similar pieces from 900 DT to 2,000 DT — what feels fair for both sides?',
        'C’est du bois massif avec des panneaux floraux peints à la main et un peu d’usure aux charnières. J’ai vu des pièces similaires entre 900 DT et 2 000 DT — qu’est-ce qui vous semble juste pour les deux parties ?',
        'إنها من الخشب الصلب بألواح زهرية مرسومة يدويًا مع بعض التآكل في المفصلات. رأيت قطعًا مشابهة بين 900 و2000 د.ت — ما السعر العادل للطرفين في رأيكم؟',
      ),
      listingId: null,
      images: [seedImage('/images/wardrobe-vintage.jpg', 2)],
      likes: ['u1', 'u2', 'u4', 'u5'], comments: [], createdAt: ago(7),
    },
    {
      id: 'p10', authorId: 'u2', type: 'question', category: 'desk',
      title: t('Best way to protect a walnut desk during a move?', 'Comment protéger un bureau en noyer pendant un déménagement ?', 'ما أفضل طريقة لحماية مكتب الجوز أثناء النقل؟'),
      body: t(
        'I’m moving from Sousse to Tunis next week. Is a moving blanket enough, or should I remove the drawer and wrap it separately? Any tips from people who have moved solid wood furniture?',
        'Je déménage de Sousse à Tunis la semaine prochaine. Une couverture de déménagement suffit-elle, ou faut-il retirer le tiroir et l’emballer à part ? Vos conseils sont les bienvenus !',
        'سأنتقل من سوسة إلى تونس الأسبوع القادم. هل يكفي غطاء النقل أم يجب إخراج الدرج وتغليفه بشكل منفصل؟ أنتظر نصائح من جربوا نقل أثاث خشبي.',
      ),
      listingId: null,
      images: [seedImage('/images/desk-walnut.jpg', 4)],
      likes: ['u1', 'u3', 'u4'], comments: [], createdAt: ago(20),
    },
    {
      id: 'p11', authorId: 'u5', type: 'question', category: 'sofa',
      title: t('Bouclé or linen for a small salon?', 'Bouclé ou lin pour un petit salon ?', 'قماش البوكليه أم الكتان لصالون صغير؟'),
      body: t(
        'I’m restyling a compact living room in Nabeul — warm white walls and olive accents. I love the texture of bouclé but worry about stains. Is linen easier to live with?',
        'Je relooke un petit salon à Nabeul — murs blanc chaud et touches d’olive. J’adore la texture du bouclé mais je crains les taches. Le lin est-il plus facile à vivre au quotidien ?',
        'أعيد تجديد صالون صغير في نابل — جدران بيضاء دافئة ولمسات زيتونية. أحب ملمس البوكليه لكنني أخشى البقع. هل الكتان أسهل في الاستخدام اليومي؟',
      ),
      listingId: null,
      images: [seedImage('/images/sofa-beige.jpg', 6)],
      likes: ['u1', 'u3'], comments: [], createdAt: ago(32),
    },
    {
      id: 'p12', authorId: 'u4', type: 'question', category: 'decor',
      title: t('Bundle or sell separately for a moving sale?', 'Vendre en lot ou séparément pour un déménagement ?', 'البيع كطقم أم منفصلًا في تخفيضات الانتقال؟'),
      body: t(
        'I’m selling a sofa, two nightstands and a TV console before moving. Do bundles sell faster than individual pieces? I’d love to hear what worked for you.',
        'Je vends un canapé, deux chevets et un meuble TV avant de déménager. Les lots partent-ils plus vite que les pièces à l’unité ? Vos retours m’aideraient beaucoup.',
        'أبيع كنبة وطاولتي نوم وطاولة تلفاز قبل الانتقال. هل تُباع الأطقم أسرع من القطع المنفردة؟ شاركوني تجاربكم.',
      ),
      listingId: null,
      images: [], likes: ['u2'], comments: [], createdAt: ago(50),
    },
  ];

  const postById = Object.fromEntries(posts.map((p) => [p.id, p]));
  const addComment = (postId, id, userId, hours, body) => {
    postById[postId].comments.push({ id, userId, body, createdAt: ago(hours) });
  };

  addComment('p1', 'c1', 'u3', 36, t('The emerald colour is gorgeous! Does it fit through a standard doorway?', 'La couleur émeraude est magnifique ! Passe-t-il par une porte standard ?', 'اللون الزمردي رائع! هل يمر عبر باب عادي؟'));
  addComment('p1', 'c2', 'u1', 34, t('Yes — the legs unscrew, we moved it through a 75 cm door easily.', 'Oui — les pieds se dévissent, il est passé facilement par une porte de 75 cm.', 'نعم — الأرجل تُفك، أدخلناه بسهولة من باب بعرض 75 سم.'));
  addComment('p2', 'c3', 'u4', 15, t('Would you split the set? I only need four chairs.', 'Accepteriez-vous de séparer le lot ? J’ai seulement besoin de quatre chaises.', 'هل يمكن فصل الطقم؟ أحتاج أربعة كراسي فقط.'));
  addComment('p2', 'c4', 'u1', 14, t('I’d rather keep the set together for now — I’ll let you know if that changes.', 'Je préfère garder l’ensemble pour l’instant — je vous tiens au courant si cela change.', 'أفضّل إبقاء الطقم كاملًا حاليًا — سأخبرك إن تغيّر الأمر.'));
  addComment('p3', 'c5', 'u5', 24, t('Looks so cosy! Are the covers removable?', 'Il a l’air si confortable ! Les housses sont-elles amovibles ?', 'تبدو مريحة جدًا! هل الأغطية قابلة للفك؟'));
  addComment('p3', 'c6', 'u3', 23, t('Yes, zip covers on both seat and back cushions.', 'Oui, housses à fermeture éclair sur les assises et les dossiers.', 'نعم، أغطية بسحّاب للمقاعد ومساند الظهر.'));
  addComment('p5', 'c7', 'u3', 66, t('Do the nightstands have drawers?', 'Les chevets ont-ils des tiroirs ?', 'هل تحتوي طاولتا النوم على أدراج؟'));
  addComment('p5', 'c8', 'u4', 64, t('Yes, one drawer each with soft-close runners.', 'Oui, un tiroir chacun avec coulisses à fermeture douce.', 'نعم، درج واحد لكل منهما بمسار إغلاق هادئ.'));
  addComment('p6', 'c9', 'u2', 40, t('That colour is everything. Does it cool well in summer?', 'Cette couleur est sublime. Refroidit-il bien en été ?', 'هذا اللون رائع جدًا. هل يبرّد جيدًا في الصيف؟'));
  addComment('p6', 'c10', 'u5', 38, t('Very well — it’s a 2019 model, serviced last month.', 'Très bien — c’est un modèle 2019, entretenu le mois dernier.', 'جيد جدًا — إنها من طراز 2019 وتمت صيانتها الشهر الماضي.'));
  addComment('p9', 'c11', 'u1', 6, t('The painted panels are the selling point — I’d list it around 1,300 DT and leave a little room for offers.', 'Les panneaux peints sont l’atout principal — je l’afficherais autour de 1 300 DT en gardant une marge pour les offres.', 'الألواح المرسومة هي نقطة البيع الأساسية — كنت سأعرضها بحوالي 1300 د.ت مع ترك مجال للتفاوض.'));
  addComment('p9', 'c12', 'u2', 5, t('Agree with Amina. Add the exact dimensions and mention whether the original keys are included.', 'D’accord avec Amina. Ajoutez les dimensions exactes et précisez si les clés d’origine sont incluses.', 'أوافق أمينة. أضيفي الأبعاد الدقيقة واذكري إن كانت المفاتيح الأصلية مشمولة.'));
  addComment('p10', 'c13', 'u4', 18, t('Remove the drawer, wrap the top in a blanket and tape cardboard over the corners. Works every time.', 'Retirez le tiroir, enveloppez le plateau dans une couverture et scotchez du carton sur les coins. Efficace à chaque fois.', 'أخرج الدرج، لفّ السطح ببطانية وضع كرتونًا على الزوايا. طريقة ناجحة دائمًا.'));
  addComment('p10', 'c14', 'u5', 16, t('Use stretch wrap after the blanket so nothing slides. Good luck with the move!', 'Utilisez du film étirable après la couverture pour que rien ne glisse. Bon déménagement !', 'استخدم الفيلم اللاصق بعد البطانية حتى لا ينزلق شيء. بالتوفيق في الانتقال!'));
  addComment('p11', 'c15', 'u1', 30, t('Linen is much easier to clean with removable covers. Bouclé looks amazing but keep it away from red wine and toddlers!', 'Le lin est bien plus facile à nettoyer avec des housses amovibles. Le bouclé est superbe mais éloignez-le du vin rouge et des tout-petits !', 'الكتان أسهل بكثير في التنظيف بأغطية قابلة للفك. البوكليه رائع لكن أبعديه عن النبيذ الأحمر والأطفال الصغار!'));
  addComment('p11', 'c16', 'u3', 28, t('Go for warm linen and add bouclé cushions — best of both worlds.', 'Choisissez un lin chaleureux et ajoutez des coussins en bouclé — le meilleur des deux mondes.', 'اختاري كتانًا دافئًا وأضيفي وسائد بوكليه — أفضل ما في العالمين.'));
  addComment('p12', 'c17', 'u3', 47, t('Bundles move faster if the discount is clear — try 10–15% off the set and still list individual prices.', 'Les lots partent plus vite si la remise est claire — essayez -10 à -15 % sur l’ensemble tout en affichant les prix à l’unité.', 'تُباع الأطقم أسرع إذا كان الخصم واضحًا — جرّب خصم 10 إلى 15% مع عرض أسعار القطع المنفردة.'));

  const offers = [
    {
      id: 'o1', listingId: 'l1', buyerId: 'u2', sellerId: 'u1', amount: 1050, status: 'pending',
      message: t('Would you take 1,050 DT? I can pick up this Saturday.', 'Accepteriez-vous 1 050 DT ? Je peux passer samedi.', 'هل تقبلين 1050 د.ت؟ يمكنني الاستلام السبت.'),
      createdAt: ago(5), respondedAt: null,
    },
    {
      id: 'o2', listingId: 'l6', buyerId: 'u5', sellerId: 'u1', amount: 700, status: 'pending',
      message: t('I love the green chairs — could you do 700 DT for the whole set?', 'J’adore les chaises vertes — 700 DT pour l’ensemble, ça vous irait ?', 'أحب الكراسي الخضراء — هل تقبلين 700 د.ت للطقم كامل؟'),
      createdAt: ago(22), respondedAt: null,
    },
    {
      id: 'o3', listingId: 'l9', buyerId: 'u1', sellerId: 'u3', amount: 140, status: 'pending',
      message: t('Would 140 DT work for the stool? I can collect tomorrow.', '140 DT pour le tabouret, ça vous va ? Je peux venir demain.', 'هل تناسبك 140 د.ت للكرسي؟ يمكنني الاستلام غدًا.'),
      createdAt: ago(3), respondedAt: null,
    },
    {
      id: 'o4', listingId: 'l20', buyerId: 'u2', sellerId: 'u1', amount: 1200, status: 'accepted',
      message: t('I can offer 1,200 DT and collect this week.', 'Je propose 1 200 DT et je viens le chercher cette semaine.', 'أعرض 1200 د.ت وأستلمه هذا الأسبوع.'),
      createdAt: ago(130), respondedAt: ago(120),
    },
  ];

  const conversations = [
    { id: 'cv1', participants: ['u1', 'u2'], listingId: 'l20', createdAt: ago(241), updatedAt: ago(119) },
    { id: 'cv2', participants: ['u1', 'u2'], listingId: 'l1', createdAt: ago(8), updatedAt: ago(5) },
    { id: 'cv3', participants: ['u1', 'u5'], listingId: 'l6', createdAt: ago(25), updatedAt: ago(22) },
    { id: 'cv4', participants: ['u1', 'u3'], listingId: 'l9', createdAt: ago(4.5), updatedAt: ago(3.5) },
  ];

  const messages = [
    { id: 'm1', conversationId: 'cv1', senderId: 'u2', body: t('Hi Amina! Is the beige modular sofa still available?', 'Bonjour Amina ! Le canapé modulable beige est-il toujours disponible ?', 'مرحبًا أمينة! هل الكنبة البيج القابلة للتعديل ما زالت متاحة؟'), createdAt: ago(241), readBy: ['u1', 'u2'] },
    { id: 'm2', conversationId: 'cv1', senderId: 'u1', body: t('Hi Youssef! Yes it is — it’s in lovely condition, we’re only selling because we’re moving.', 'Bonjour Youssef ! Oui, il est en très bel état, nous le vendons seulement parce que nous déménageons.', 'مرحبًا يوسف! نعم ما زالت متاحة — حالتها رائعة ونبيعها فقط لأننا سننتقل.'), createdAt: ago(238), readBy: ['u1', 'u2'] },
    { id: 'm3', conversationId: 'cv1', senderId: 'u2', body: t('Perfect. I’ve sent an offer for 1,200 DT — I can collect this week.', 'Parfait. J’ai envoyé une offre à 1 200 DT — je peux venir la chercher cette semaine.', 'ممتاز. أرسلت عرضًا بـ 1200 د.ت — يمكنني الاستلام هذا الأسبوع.'), createdAt: ago(130), readBy: ['u1', 'u2'] },
    { id: 'm4', conversationId: 'cv1', senderId: 'u1', body: t('Accepted! Thank you Youssef, see you Saturday.', 'Offre acceptée ! Merci Youssef, à samedi.', 'تم القبول! شكرًا يوسف، أراك السبت.'), createdAt: ago(120), readBy: ['u1', 'u2'] },
    { id: 'm5', conversationId: 'cv2', senderId: 'u2', body: t('Hi Amina! Is the emerald sofa still available?', 'Bonjour Amina ! Le canapé émeraude est-il toujours disponible ?', 'مرحبًا أمينة! هل الكنبة الزمردية ما زالت متاحة؟'), createdAt: ago(7), readBy: ['u1', 'u2'] },
    { id: 'm6', conversationId: 'cv2', senderId: 'u1', body: t('Hi Youssef, yes it is! It’s in great shape — barely used in a smoke-free home.', 'Bonjour Youssef, oui ! Il est en excellent état — très peu utilisé dans une maison sans fumée.', 'مرحبًا يوسف، نعم! حالتها ممتازة — استُخدمت قليلًا في منزل بلا تدخين.'), createdAt: ago(6), readBy: ['u1', 'u2'] },
    { id: 'm7', conversationId: 'cv2', senderId: 'u2', body: t('It looks lovely. Would you consider 1,050 DT? I can pick it up on Saturday.', 'Il est très beau. Accepteriez-vous 1 050 DT ? Je peux venir le chercher samedi.', 'تبدو رائعة. هل تقبلين 1050 د.ت؟ يمكنني استلامها السبت.'), createdAt: ago(5), readBy: ['u2'] },
    { id: 'm8', conversationId: 'cv3', senderId: 'u5', body: t('Salam Amina! Are the green chairs comfortable for long dinners?', 'Salam Amina ! Les chaises vertes sont-elles confortables pour les longs dîners ?', 'سلام أمينة! هل الكراسي الخضراء مريحة للعشاء الطويل؟'), createdAt: ago(24), readBy: ['u1', 'u5'] },
    { id: 'm9', conversationId: 'cv3', senderId: 'u1', body: t('Salam Ines! Very comfortable — we’ve had eight-hour dinners around that table.', 'Salam Ines ! Très confortables — nous avons fait des dîners de huit heures autour de cette table.', 'سلام إيناس! مريحة جدًا — قضينا عشاءات طويلة حول تلك الطاولة.'), createdAt: ago(23), readBy: ['u1', 'u5'] },
    { id: 'm10', conversationId: 'cv3', senderId: 'u5', body: t('Amazing. I’ve just sent an offer of 700 DT for the set.', 'Génial. Je viens d’envoyer une offre de 700 DT pour l’ensemble.', 'رائع. أرسلت للتو عرضًا بـ 700 د.ت للطقم.'), createdAt: ago(22), readBy: ['u5'] },
    { id: 'm11', conversationId: 'cv4', senderId: 'u1', body: t('Hi Salma, is the beech stool still available?', 'Bonjour Salma, le tabouret en hêtre est-il toujours disponible ?', 'مرحبًا سلمى، هل كرسي الزان ما زال متاحًا؟'), createdAt: ago(4.5), readBy: ['u1', 'u3'] },
    { id: 'm12', conversationId: 'cv4', senderId: 'u3', body: t('Yes it is! It’s very sturdy and the seat has no scratches.', 'Oui ! Il est très robuste et l’assise n’a aucune rayure.', 'نعم ما زال متاحًا! متين جدًا والمقعد بلا أي خدوش.'), createdAt: ago(3.5), readBy: ['u3'] },
  ];

  const notifications = [
    { id: 'n1', userId: 'u1', type: 'offer_received', actorId: 'u2', offerId: 'o1', listingId: 'l1', createdAt: ago(5), read: false },
    { id: 'n2', userId: 'u1', type: 'offer_received', actorId: 'u5', offerId: 'o2', listingId: 'l6', createdAt: ago(22), read: false },
    { id: 'n3', userId: 'u1', type: 'comment', actorId: 'u3', postId: 'p1', commentId: 'c1', createdAt: ago(36), read: true },
    { id: 'n4', userId: 'u2', type: 'offer_accepted', actorId: 'u1', offerId: 'o4', listingId: 'l20', createdAt: ago(120), read: true },
    { id: 'n5', userId: 'u3', type: 'comment', actorId: 'u1', postId: 'p9', commentId: 'c11', createdAt: ago(6), read: false },
    { id: 'n6', userId: 'u3', type: 'offer_received', actorId: 'u1', offerId: 'o3', listingId: 'l9', createdAt: ago(3), read: false },
    { id: 'n7', userId: 'u1', type: 'comment', actorId: 'u3', postId: 'p1', commentId: 'c1', createdAt: ago(36), read: true },
  ];

  const saves = [
    { userId: 'u1', listingId: 'l2', createdAt: ago(20) },
    { userId: 'u1', listingId: 'l8', createdAt: ago(60) },
    { userId: 'u1', listingId: 'l14', createdAt: ago(40) },
    { userId: 'u2', listingId: 'l1', createdAt: ago(7) },
    { userId: 'u2', listingId: 'l9', createdAt: ago(26) },
    { userId: 'u5', listingId: 'l1', createdAt: ago(30) },
    { userId: 'u5', listingId: 'l6', createdAt: ago(23) },
  ];

  return {
    meta: {
      version: 1,
      seededAt: new Date().toISOString(),
      categories: CATEGORIES,
      conditions: CONDITIONS,
      cities: CITIES,
    },
    users,
    listings,
    posts,
    offers,
    conversations,
    messages,
    notifications,
    saves,
    uploads: {},
    reports: [],
    moderationLogs: [],
  };
}

export function seedDatabase() {
  const db = buildSeed();
  setDB(db);
  return db;
}

const isDirectRun = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('server/seed.js');
if (isDirectRun) {
  const db = seedDatabase();
  console.log(`Diar database seeded → ${dbFilePath()}`);
  console.log(`${db.users.length} users, ${db.listings.length} listings, ${db.posts.length} posts, ${db.conversations.length} conversations`);
  console.log('Demo login: amina@diar.tn / demo1234');
  void newId;
}
