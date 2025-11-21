# วิธีนำไฟล์ขึ้น Server AWS (สำหรับมือใหม่)

มี 2 วิธีง่ายๆ ในการนำไฟล์ `deploy_package.zip` ขึ้นไปบน AWS ครับ เลือกวิธีที่คุณถนัดได้เลย

---

## วิธีที่ 1: ใช้โปรแกรม WinSCP (แนะนำสำหรับคนชอบแบบ Drag & Drop)
วิธีนี้เหมือนการย้ายไฟล์ในเครื่องตัวเอง เห็นภาพง่ายครับ

1.  **ดาวน์โหลดและติดตั้ง**:
    *   โหลดโปรแกรม **WinSCP** (ฟรี) จาก Google แล้วติดตั้งลงเครื่อง

2.  **เตรียมข้อมูลเชื่อมต่อ**:
    *   **Host name**: ใส่ `Public IPv4 address` ของ AWS (เช่น `54.123.45.67`)
    *   **User name**: ส่วนใหญ่จะเป็น `ubuntu` หรือ `ec2-user`
    *   **Password**: (เว้นว่างไว้ ถ้าใช้ Key File)
    *   **Advanced...**:
        *   คลิกปุ่ม **Advanced** > เมนู **SSH** > **Authentication**
        *   ช่อง **Private key file**: เลือกไฟล์ `.pem` หรือ `.ppk` ที่คุณได้ตอนสร้าง Server AWS
        *   กด OK

3.  **เชื่อมต่อ**:
    *   กดปุ่ม **Login**
    *   ถ้าเชื่อมต่อสำเร็จ ฝั่งซ้ายคือเครื่องคุณ ฝั่งขวาคือ Server AWS

4.  **อัปโหลด**:
    *   ลากไฟล์ `deploy_package.zip` จากฝั่งซ้าย ไปวางฝั่งขวา
    *   เสร็จเรียบร้อย!

---

## วิธีที่ 2: ใช้คำสั่ง PowerShell (ไม่ต้องลงโปรแกรมเพิ่ม)

ถ้าคุณมีไฟล์กุญแจ (`.pem`) อยู่ในเครื่องแล้ว สามารถใช้คำสั่งนี้ใน Terminal ของ Cursor ได้เลย

**รูปแบบคำสั่ง:**
```powershell
scp -i "ที่อยู่ไฟล์กุญแจ.pem" deploy_package.zip ubuntu@เลข_IP_ของ_AWS:~/
```

**ตัวอย่างจริง (สมมติไฟล์กุญแจชื่อ `my-key.pem` อยู่ที่ Desktop และ IP คือ `1.2.3.4`):**
```powershell
scp -i "C:\Users\GPU2Shop\Desktop\my-key.pem" deploy_package.zip ubuntu@1.2.3.4:~/
```

---

## หลังจากอัปโหลดเสร็จแล้ว (ทั้ง 2 วิธี)

ต้องเข้าไปแตกไฟล์และรัน Server ตามขั้นตอนเหล่านี้:

1.  **Remote เข้า Server** (ใช้ SSH):
    ```powershell
    ssh -i "path/to/key.pem" ubuntu@<AWS-IP>
    ```

2.  **รันคำสั่งติดตั้ง (ทีละบรรทัด)**:
    ```bash
    # 1. ติดตั้ง Unzip และ Node.js
    sudo apt-get update
    sudo apt-get install -y unzip
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs

    # 2. แตกไฟล์
    unzip deploy_package.zip -d my-api-slot
    cd my-api-slot

    # 3. ติดตั้งโปรแกรมช่วยรัน (PM2) และ Library
    sudo npm install -g pm2
    npm install

    # 4. เริ่มรัน Server
    pm2 start ecosystem.config.js --env production
    
    # 5. บันทึกให้มันเปิดเองตอนรีเครื่อง
    pm2 save
    pm2 startup
    ```

🎉 **เสร็จสิ้น!** ตอนนี้ Server ของคุณทำงานอยู่บน AWS แล้วครับ

