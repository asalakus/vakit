import glob
from PIL import Image
ic=Image.open('resources/splash_icon.png').convert('RGBA')
for p in glob.glob('android/app/src/main/res/**/splash.png',recursive=True):
    w,h=Image.open(p).size;im=Image.new('RGB',(w,h),'#0d3b2e');s=int(min(w,h)*.34);i=ic.resize((s,s))
    im.paste(i,((w-s)//2,(h-s)//2),i);im.save(p)
