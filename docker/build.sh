#!/bin/sh
# ดึงตัวเลขใหม่ สร้างเว็บ แล้ววางไฟล์ใน /site ให้ nginx
# ดึงไม่ได้หรือข้อมูลใหม่ใช้ไม่ได้ จะใช้ตัวเลขเดิมใน data/ แทน ไม่ทำให้เว็บเปิดไม่ได้
set -eu
rm -rf /tmp/data && cp -r data /tmp/data

update() {
  echo "== อัปเดต $1"
  timeout 180 npm run -s "$1" || echo "!! อัปเดต $1 ไม่สำเร็จ ใช้ตัวเลขเดิม"
}
update fetch-gdp
update fetch-indicators

echo "== สร้างเว็บ"
if ! npm run -s build; then
  cmp -s data/gdp.json /tmp/data/gdp.json && cmp -s data/indicators.json /tmp/data/indicators.json && exit 1
  echo "!! สร้างด้วยตัวเลขใหม่ไม่ผ่าน ลองใหม่ด้วยตัวเลขเดิม"
  cp /tmp/data/*.json data/
  npm run -s build
fi

rm -rf /site/* && cp -r dist/. /site/
echo "== เสร็จแล้ว เปิด http://localhost:${PORT:-8080}"
