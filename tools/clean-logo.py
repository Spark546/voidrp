"""
أداة تنظيف الشعارات - VOID RP
-------------------------------------------------------------------
تحذف الخلفية السوداء المحيطة بالشعار فقط، وتحافظ على الأسود الموجود
داخل التصميم نفسه (مثل عين شعار الأمن العام وكلماته).

طريقة العمل: تبدأ من حواف الصورة وتنتشر للداخل عبر البكسلات السوداء
المتصلة ببعضها فقط، فلا تصل إلى الأسود المعزول داخل الشعار.

الاستخدام:
    python tools/clean-logo.py assets/public-security.png

ولتفتيح شعار ألوانه داكنة حتى يظهر على خلفية الموقع الكحلية:
    python tools/clean-logo.py --brighten assets/health.png
"""

import sys
from collections import deque
from PIL import Image, ImageEnhance

# معاملات التفتيح لكل قناة لون (تميل بالنتيجة نحو الفاتح دون تغيير هوية اللون)
BRIGHTEN = (1.9, 1.55, 1.9)

# أقصى قيمة لون تُعتبر "خلفية سوداء"
BG_THRESHOLD = 70
# حد تنعيم الحواف الداكنة المتبقية حول الشعار
EDGE_THRESHOLD = 120


def brighten(img):
    """يفتح ألوان الشعار الداكنة مع الإبقاء على الشفافية كما هي."""
    r, g, b, a = img.split()
    return Image.merge("RGBA", (
        ImageEnhance.Brightness(r).enhance(BRIGHTEN[0]),
        ImageEnhance.Brightness(g).enhance(BRIGHTEN[1]),
        ImageEnhance.Brightness(b).enhance(BRIGHTEN[2]),
        a,
    ))


def clean(path, do_brighten=False):
    img = Image.open(path).convert("RGBA")
    w, h = img.size
    px = img.load()

    # لو الخلفية شفافة أصلًا فلا حاجة لإزالة خلفية
    if px[0, 0][3] == 0:
        if do_brighten:
            brighten(img).save(path)
            print(f"{path}: already transparent, brightened only")
        else:
            print(f"{path}: already transparent, skipped")
        return

    transparent = [[False] * w for _ in range(h)]
    queue = deque()

    def is_bg(x, y):
        r, g, b, a = px[x, y]
        return a > 0 and max(r, g, b) <= BG_THRESHOLD

    # نقاط الانطلاق: كل بكسلات الحواف الأربع
    for x in range(w):
        for y in (0, h - 1):
            if not transparent[y][x] and is_bg(x, y):
                transparent[y][x] = True
                queue.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not transparent[y][x] and is_bg(x, y):
                transparent[y][x] = True
                queue.append((x, y))

    # الانتشار للداخل عبر البكسلات السوداء المتصلة
    while queue:
        x, y = queue.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not transparent[ny][nx] and is_bg(nx, ny):
                transparent[ny][nx] = True
                queue.append((nx, ny))

    cleared = 0
    for y in range(h):
        for x in range(w):
            if transparent[y][x]:
                px[x, y] = (0, 0, 0, 0)
                cleared += 1

    # تنعيم الهالة الداكنة المتبقية على حواف الشعار
    softened = 0
    for y in range(h):
        for x in range(w):
            if transparent[y][x]:
                continue
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            peak = max(r, g, b)
            if peak >= EDGE_THRESHOLD:
                continue
            touches_bg = any(
                0 <= x + dx < w and 0 <= y + dy < h and transparent[y + dy][x + dx]
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            )
            if touches_bg:
                px[x, y] = (r, g, b, int(a * peak / EDGE_THRESHOLD))
                softened += 1

    if do_brighten:
        img = brighten(img)

    img.save(path)
    print(f"{path}: background cleared {cleared}px, edges softened {softened}px"
          + (", brightened" if do_brighten else ""))


if __name__ == "__main__":
    args = sys.argv[1:]
    do_brighten = "--brighten" in args
    for target in [a for a in args if not a.startswith("--")]:
        clean(target, do_brighten)
