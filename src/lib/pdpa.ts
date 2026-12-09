// เอกสารประกาศความเป็นส่วนตัว (PDPA) ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562
// รวมข้อความทั้งภาษาไทยและอังกฤษไว้ที่ไฟล์นี้ไฟล์เดียว เพื่อให้แก้ไขได้ง่ายและตรงกันทั้งใน Modal หน้าสมัครและหน้า /privacy

export const PDPA_VERSION = "1.0";

export type PdpaSection = {
  heading: string;
  body?: string;
  bullets?: string[];
};

export type PdpaDocument = {
  title: string;
  subtitle: string;
  effectiveDateLabel: string;
  intro: string;
  sections: PdpaSection[];
  contactTitle: string;
  contactLines: string[];
};

const TH_DOCUMENT: PdpaDocument = {
  title: "ประกาศความเป็นส่วนตัว (PDPA)",
  subtitle: "ระบบสั่งจองเสื้อโปโล สำนักวิชาวิศวกรรมศาสตร์ มหาวิทยาลัยเทคโนโลยีสุรนารี",
  effectiveDateLabel: `เวอร์ชัน ${PDPA_VERSION} · ปรับปรุงล่าสุด 9 ธันวาคม 2569`,
  intro:
    "สำนักวิชาวิศวกรรมศาสตร์ มหาวิทยาลัยเทคโนโลยีสุรนารี ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของผู้สั่งจองทุกท่าน (ทั้งนักศึกษา บุคลากร ศิษย์เก่า และบุคคลภายนอก) โดยเอกสารฉบับนี้จัดทำขึ้นตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) เพื่อชี้แจงรายละเอียดการเก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคลของท่าน",
  sections: [
    {
      heading: "1. ผู้ควบคุมข้อมูลส่วนบุคคล",
      body: "สำนักวิชาวิศวกรรมศาสตร์ มหาวิทยาลัยเทคโนโลยีสุรนารี อาคารวิชาการ 1 เลขที่ 111 ถนนมหาวิทยาลัย ตำบลสุรนารี อำเภอเมืองนครราชสีมา จังหวัดนครราชสีมา 30000",
    },
    {
      heading: "2. ข้อมูลส่วนบุคคลที่เก็บรวบรวม",
      body: "ระบบจะเก็บรวบรวมข้อมูลเท่าที่จำเป็นต่อการสั่งจองและการส่งมอบเสื้อเท่านั้น ได้แก่",
      bullets: [
        "ข้อมูลบัญชีผู้ใช้: ชื่อ-นามสกุล, รหัสนักศึกษา (เฉพาะนักศึกษา มทส.), เบอร์โทรศัพท์ และอีเมล",
        "ข้อมูลคำสั่งซื้อและการชำระเงิน: รายการไซซ์และจำนวนเสื้อ, ยอดชำระ, วันเวลาที่โอน, ธนาคาร และไฟล์หลักฐานการโอนเงิน (สลิป)",
        "ข้อมูลสำหรับจัดส่งพัสดุ (เฉพาะกรณีเลือกจัดส่งทางพัสดุ): ชื่อ-นามสกุลผู้รับ, เบอร์โทรศัพท์ผู้รับ, ที่อยู่จัดส่ง, รหัสไปรษณีย์ และหมายเลขพัสดุ",
        "ข้อมูลทางเทคนิคเพื่อความปลอดภัย: โทเค็นเซสชันการเข้าสู่ระบบ (แบบเข้ารหัสทางเดียว), ประวัติการยืนยันรหัส OTP และข้อมูลป้องกันการเดารหัสผ่าน",
      ],
    },
    {
      heading: "3. วัตถุประสงค์และฐานกฎหมายในการประมวลผล",
      bullets: [
        "เพื่อยืนยันตัวตน สร้างบัญชีผู้ใช้ และจัดการการเข้าสู่ระบบ (ฐานการปฏิบัติตามสัญญาและความยินยอม)",
        "เพื่อตรวจสอบหลักฐานการชำระเงิน รวบรวมยอดผลิตเสื้อแบบ Pre-Order ส่งมอบเสื้อหน้างาน หรือจัดส่งทางพัสดุ (ฐานการปฏิบัติตามสัญญา)",
        "เพื่อติดต่อประสานงานแจ้งสถานะคำสั่งซื้อ ขอข้อมูลเพิ่มเติมกรณีสลิปไม่ถูกต้อง หรือดำเนินการคืนเงิน (ฐานการปฏิบัติตามสัญญา)",
        "เพื่อรักษาความปลอดภัยของระบบ ป้องกันการใช้งานโดยมิชอบ และตรวจสอบประวัติการดำเนินงานของเจ้าหน้าที่ (ฐานประโยชน์อันชอบธรรม)",
      ],
    },
    {
      heading: "4. การเปิดเผยข้อมูลส่วนบุคคลแก่บุคคลภายนอก",
      body: "สำนักวิชาวิศวกรรมศาสตร์จะไม่จำหน่าย แลกเปลี่ยน หรือเปิดเผยข้อมูลส่วนบุคคลของท่านเพื่อวัตถุประสงค์ทางการตลาด ข้อมูลจะถูกเข้าถึงหรือเปิดเผยเฉพาะกรณีจำเป็นต่อไปนี้เท่านั้น",
      bullets: [
        "เจ้าหน้าที่ที่ได้รับมอบหมายของสำนักวิชาวิศวกรรมศาสตร์ ตามขอบเขตสิทธิ์ที่จำเป็นต่อการตรวจสลิปและส่งมอบเสื้อ",
        "ผู้ให้บริการขนส่งพัสดุ (เฉพาะชื่อผู้รับ เบอร์โทร และที่อยู่จัดส่ง ในกรณีที่ท่านเลือกวิธีรับเสื้อแบบจัดส่งพัสดุ)",
        "หน่วยงานของรัฐหรือกรณีที่กฎหมายกำหนดให้ต้องเปิดเผย",
      ],
    },
    {
      heading: "5. ระยะเวลาการจัดเก็บและมาตรการรักษาความปลอดภัย",
      bullets: [
        "ระยะเวลาจัดเก็บ: เก็บรักษาข้อมูลตลอดระยะเวลาโครงการสั่งจอง การส่งมอบเสื้อ และระยะเวลาตรวจสอบบัญชีตามระเบียบของมหาวิทยาลัย เมื่อพ้นกำหนดจะดำเนินการลบหรือทำลายข้อมูลอย่างปลอดภัย",
        "มาตรการความปลอดภัย: รหัสผ่านถูกเข้ารหัสแบบทางเดียว (scrypt), โทเค็นเซสชันและรหัส OTP เก็บเฉพาะค่าแฮช, จำกัดสิทธิ์เข้าถึงข้อมูลและรูปสลิปตามบทบาทเจ้าหน้าที่ (RBAC) พร้อมบันทึกประวัติการทำงานของเจ้าหน้าที่ทุกครั้ง",
      ],
    },
    {
      heading: "6. สิทธิของเจ้าของข้อมูลส่วนบุคคล (ตามมาตรา 18–34 แห่ง พ.ร.บ. PDPA)",
      body: "ท่านมีสิทธิตามกฎหมายเกี่ยวกับข้อมูลส่วนบุคคลของท่าน ดังนี้",
      bullets: [
        "สิทธิขอเข้าถึงและขอรับสำเนาข้อมูลส่วนบุคคลของท่าน",
        "สิทธิขอแก้ไขข้อมูลส่วนบุคคลให้ถูกต้อง เป็นปัจจุบัน และไม่ก่อให้เกิดความเข้าใจผิด",
        "สิทธิขอให้ลบ ทำลาย หรือระงับการใช้ข้อมูลส่วนบุคคล เมื่อหมดความจำเป็นตามวัตถุประสงค์",
        "สิทธิคัดค้านการเก็บรวบรวม ใช้ หรือเปิดเผยข้อมูล และสิทธิขอถอนความยินยอม (การถอนความยินยอมไม่กระทบต่อการประมวลผลที่ได้ดำเนินการไปแล้วก่อนหน้านั้น)",
        "สิทธิร้องเรียนต่อคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) หากเห็นว่ามีการฝ่าฝืนหรือไม่ปฏิบัติตาม พ.ร.บ. PDPA",
      ],
    },
    {
      heading: "7. การเปลี่ยนแปลงประกาศความเป็นส่วนตัว",
      body: "สำนักวิชาวิศวกรรมศาสตร์อาจปรับปรุงประกาศฉบับนี้ให้เหมาะสมตามกฎหมายหรือการดำเนินงาน โดยจะเผยแพร่ฉบับปรับปรุงไว้บนหน้าประกาศความเป็นส่วนตัวของเว็บไซต์นี้",
    },
  ],
  contactTitle: "ช่องทางติดต่อเพื่อใช้สิทธิหรือสอบถามเรื่องข้อมูลส่วนบุคคล",
  contactLines: [
    "สำนักวิชาวิศวกรรมศาสตร์ อาคารวิชาการ 1 มหาวิทยาลัยเทคโนโลยีสุรนารี",
    "ผู้ประสานงาน: วีรินภ์ อาจหาญ (เจ้าหน้าที่บริหารงานทั่วไป)",
    "โทรศัพท์: 044 223735 · อีเมล: pranitta@sut.ac.th",
  ],
};

const EN_DOCUMENT: PdpaDocument = {
  title: "Privacy Notice (PDPA)",
  subtitle: "Institute of Engineering Polo Shirt Pre-Order System, Suranaree University of Technology",
  effectiveDateLabel: `Version ${PDPA_VERSION} · Last updated 9 December 2026`,
  intro:
    "The Institute of Engineering, Suranaree University of Technology (SUT) respects and protects the personal data of all applicants (students, staff, alumni, and external guests). This Privacy Notice is provided under Thailand's Personal Data Protection Act B.E. 2562 (PDPA) to explain how we collect, use, and protect your personal data.",
  sections: [
    {
      heading: "1. Data Controller",
      body: "Institute of Engineering, Academic Building 1, Suranaree University of Technology, 111 University Avenue, Suranari Subdistrict, Mueang Nakhon Ratchasima, Nakhon Ratchasima 30000, Thailand.",
    },
    {
      heading: "2. Personal Data We Collect",
      body: "We collect only the minimum personal data required to process your pre-order and deliver your shirt:",
      bullets: [
        "Account details: full name, student ID (SUT students only), phone number, and email address.",
        "Order and payment details: shirt size, quantity, total amount, transfer timestamp, bank name, and payment slip image/PDF.",
        "Parcel delivery details (only when parcel delivery is selected): recipient name, recipient phone number, shipping address, postal code, and tracking number.",
        "Technical security data: hashed login session tokens, hashed email OTP records, and login attempt throttling records.",
      ],
    },
    {
      heading: "3. Purposes and Lawful Basis",
      bullets: [
        "To verify your identity, create your account, and manage sign-in sessions (Contractual Necessity & Consent).",
        "To verify payment slips, compile pre-order production counts, hand over shirts on-site, or ship parcels (Contractual Necessity).",
        "To contact you regarding order status, payment slip corrections, or refunds if required (Contractual Necessity).",
        "To protect system security, prevent unauthorized access, and maintain administrative audit trails (Legitimate Interest).",
      ],
    },
    {
      heading: "4. Disclosure to Third Parties",
      body: "We do not sell, rent, or share your personal data for marketing purposes. Data is accessed or disclosed only as necessary:",
      bullets: [
        "Authorized staff of the Institute of Engineering strictly according to their assigned administrative role (payment verification or fulfillment).",
        "Postal or parcel delivery carriers (recipient name, phone number, and delivery address only when you choose parcel delivery).",
        "Government authorities or where required by applicable law.",
      ],
    },
    {
      heading: "5. Retention Period and Security Measures",
      bullets: [
        "Retention: Personal data is retained for the duration of the pre-order round, shirt distribution, and university accounting audit period, after which it will be securely deleted or destroyed.",
        "Security: Passwords are encrypted using one-way scrypt hashing; session tokens and OTP codes are stored only as cryptographic hashes; access to orders and payment slips is restricted by role-based access control (RBAC) with full admin audit logging.",
      ],
    },
    {
      heading: "6. Your Data Subject Rights (Sections 18–34 of the PDPA)",
      body: "Under the PDPA, you have the right to:",
      bullets: [
        "Request access to and obtain a copy of your personal data.",
        "Request rectification of inaccurate or outdated personal data.",
        "Request erasure, destruction, or restriction of processing once data is no longer needed.",
        "Object to processing or withdraw your consent at any time (withdrawal does not affect processing lawfully carried out prior to withdrawal).",
        "Lodge a complaint with the Personal Data Protection Committee (PDPC) if you believe your rights under the PDPA have been infringed.",
      ],
    },
    {
      heading: "7. Updates to This Notice",
      body: "The Institute of Engineering may update this Privacy Notice when necessary to reflect operational or legal changes. The latest version will always be published on this website.",
    },
  ],
  contactTitle: "Contact Us to Exercise Your Rights",
  contactLines: [
    "Institute of Engineering, Academic Building 1, Suranaree University of Technology",
    "Coordinator: Veerin Arthan (General Administration Officer)",
    "Phone: 044 223735 · Email: pranitta@sut.ac.th",
  ],
};

export function getPdpaDocument(locale: string): PdpaDocument {
  return locale === "en" ? EN_DOCUMENT : TH_DOCUMENT;
}
