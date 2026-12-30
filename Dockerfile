# ใช้โดย service "build" ใน compose.yaml: ดึงตัวเลขใหม่แล้วสร้างเว็บทุกครั้งที่เริ่ม
# ใช้ตัวเต็ม ไม่ใช่ slim เพราะ better-sqlite3 ต้องคอมไพล์ด้วย Python และ gcc
FROM node:24
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
CMD ["sh", "docker/build.sh"]
