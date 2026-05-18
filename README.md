# SplitBite

เว็บแอปหน้าเดียวสำหรับหารค่าอาหารแบบแฟร์ พร้อม QR PromptPay ใช้ Next.js, TypeScript และ Tailwind CSS พร้อม deploy บน Vercel

## Features

- Modern mobile-first iOS glass fintech UI พร้อม sticky summary bar, dark mode และ autosave ด้วย localStorage
- เพิ่ม/ลบผู้สั่งอาหารได้ไม่จำกัด
- การ์ดผู้สั่งอาหารพร้อม avatar, badge สัดส่วนการกิน และ validation แบบ realtime
- กรอกรายการอาหารต่อผู้สั่ง และเพิ่มรายการแชร์ เช่น หม้อไฟหรือของหวานรวม
- เลือกวิธีหารได้ 4 แบบ: Fair Split, Equal Split, Weighted Split, Shared Only
- ส่วนลด, Service Charge, VAT และค่าส่ง รองรับทั้งโหมดบาทและเปอร์เซ็นต์
- คำนวณด้วยหน่วยสตางค์ พร้อม smart rounding: ไม่ปัด, ใกล้สุด 1, 5 หรือ 10 บาท
- Summary แสดงทั้งส่วนลดที่กรอกและมูลค่าส่วนลดจริงเป็นบาท
- Expense settings แบบพับ/ขยายได้ และ split method แบบ segmented control
- คำนวณได้แม้ยังไม่กรอก PromptPay
- Account Profile สำหรับ PromptPay รองรับหลายบัญชี พร้อมบันทึก/restore จาก localStorage
- สร้าง QR PromptPay แยกต่อผู้สั่งเมื่อกรอกชื่อบัญชีและเบอร์หรือเลขบัตรประชาชนผู้รับเงิน
- Payment cards แสดงชื่อบัญชี, PromptPay แบบ masked, ชื่อผู้สั่ง, ยอดที่ต้องจ่าย, QR, ปุ่ม Copy, Share LINE, แชร์การ์ด PNG และ Save QR
- สถานะจ่ายเงิน: รอโอน, รอตรวจสอบ, โอนแล้ว พร้อม confetti เมื่อ mark paid
- Local history สำหรับบันทึกและเปิดบิลล่าสุด
- Quick actions: ล้างทั้งหมด, โหลดตัวอย่าง, แชร์สรุปทั้งหมด
- Motion animations และ confetti หลังสร้าง QR หรือ mark paid สำเร็จ

## Run Local

```bash
npm install
npm run dev
```

เปิดเบราว์เซอร์ที่ `http://localhost:3000`

## Google Document AI Setup

1. In Google Cloud Console, create or select a project.
2. Enable `Document AI API`.
3. Go to Document AI > Processors > Create Processor.
4. Choose `Expense Parser`.
5. Copy the processor details:
   - Project ID
   - Location, for example `us`, `eu`, or `asia-southeast1`
   - Processor ID
6. Create a service account and grant it a Document AI role such as `Document AI API User`.
7. Create a JSON key for that service account.
8. Create `.env.local` in the project root:

```bash
GOOGLE_PROJECT_ID=your_project_id
GOOGLE_LOCATION=your_processor_location
GOOGLE_PROCESSOR_ID=your_processor_id
GOOGLE_CLIENT_EMAIL=your_service_account_email
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Restart the dev server after changing `.env.local`.

For Vercel, add the same variables in Project Settings > Environment Variables. Keep `GOOGLE_PRIVATE_KEY` quoted and preserve `\n` newlines.

## OCR Usage

1. Click `สแกนบิล`.
2. Upload or take one or more receipt files. Supported types: PDF, JPEG, PNG, WebP.
3. Each file must be 10MB or smaller.
4. The app sends the file only to `POST /api/document-ai`; files are not stored permanently.
5. Review the OCR result before importing. You can edit item names, quantity, price, discount, service charge, VAT, and grand total.
6. If confidence is below `0.8`, the app warns that the scan may be inaccurate.
7. Click `นำเข้ารายการ` only after reviewing the result.

## Production Build

```bash
npm run typecheck
npm run build
```

## Deploy บน Vercel

1. Push โปรเจกต์นี้ขึ้น GitHub, GitLab หรือ Bitbucket
2. เข้า `https://vercel.com` แล้วกด `Add New...` > `Project`
3. เลือก repository ของ `SplitBite`
4. ตั้งค่า Framework Preset เป็น `Next.js`
5. ใช้ค่า default:
   - Install Command: `npm install`
   - Build Command: `npm run build`
   - Output Directory: ปล่อยว่างตามค่า Next.js
6. กด `Deploy`
7. หลัง deploy เสร็จ Vercel จะให้ production URL สำหรับใช้งานทันที

## Calculation Rules

- `originalTotal` คือผลรวมยอดอาหารของผู้สั่งทั้งหมด
- ส่วนลดถูกจำกัดไม่ให้เกิน `originalTotal`
- Fair Split: ผู้สั่งจ่ายตามรายการตัวเอง + ส่วนแบ่งรายการแชร์ และกระจายส่วนลด/Service/VAT/ค่าส่งตามสัดส่วนยอดอาหาร
- Equal Split: รวมยอดสุทธิสุดท้ายแล้วหารเท่ากันทุกผู้สั่ง
- Weighted Split: รวมยอดสุทธิสุดท้ายแล้วหารตามน้ำหนักที่กำหนด
- Shared Only: คิดเฉพาะรายการแชร์
- ส่วนลด, Service Charge, VAT และค่าส่ง / ค่าบริการเพิ่มเติมรองรับโหมดบาทและเปอร์เซ็นต์
- Service Charge และ VAT คำนวณจากยอดหลังหักส่วนลด แล้วกระจายตาม split mode ที่เลือก
- หลังปัดเศษ ระบบจะบวก/ลบส่วนต่างให้ผู้สั่งรายสุดท้าย เพื่อให้ยอดรวมของทุกผู้สั่งตรงกับยอดสุทธิ

ค่าเริ่มต้นในหน้าเว็บคือ `ผู้สั่ง #1 = 70`, `ผู้สั่ง #2 = 50`, `ส่วนลด = 20` ซึ่งได้ผลลัพธ์ประมาณ `ผู้สั่ง #1 = 58.33` และ `ผู้สั่ง #2 = 41.67`
