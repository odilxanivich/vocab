#!/usr/bin/env python3
"""content/<set>.txt  →  www/sets/<set>.json + www/sets/index.json
Line format (| separated):  word | pos | English | Uzbek | Russian | English definition | Korean example | English example
pos: n v a ad pr nu de in ex id sl pa co dn.  Lines starting with # are ignored. Duplicates (same word+English) are skipped."""
import json,re,os,sys
I=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h']
V=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i']
F=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ']
END={'':'','ㄱ':'k','ㄲ':'k','ㄳ':'k','ㄴ':'n','ㄵ':'n','ㄶ':'n','ㄷ':'t','ㄹ':'l','ㄺ':'k','ㄻ':'m','ㄼ':'l','ㄽ':'l','ㄾ':'l','ㄿ':'p','ㅀ':'l','ㅁ':'m','ㅂ':'p','ㅄ':'p','ㅅ':'t','ㅆ':'t','ㅇ':'ng','ㅈ':'t','ㅊ':'t','ㅋ':'k','ㅌ':'t','ㅍ':'p','ㅎ':'t'}
# before vowel (liaison): (stays, moves-as-initial)
LIA={'ㄱ':('','g'),'ㄲ':('','kk'),'ㄳ':('k','s'),'ㄴ':('','n'),'ㄵ':('n','j'),'ㄶ':('','n'),'ㄷ':('','d'),'ㄹ':('','r'),'ㄺ':('l','g'),'ㄻ':('l','m'),'ㄼ':('l','b'),'ㄽ':('l','s'),'ㄾ':('l','t'),'ㄿ':('l','p'),'ㅀ':('','r'),'ㅁ':('','m'),'ㅂ':('','b'),'ㅄ':('p','s'),'ㅅ':('','s'),'ㅆ':('','ss'),'ㅈ':('','j'),'ㅊ':('','ch'),'ㅋ':('','k'),'ㅌ':('','t'),'ㅍ':('','p'),'ㅎ':('','')}
def dec(c):
    o=ord(c)-0xAC00
    if not 0<=o<11172: return None
    return o//588, (o%588)//28, F[o%28]
def rom(word):
    out=[];chars=list(word);ov={}
    for i,c in enumerate(chars):
        d=dec(c)
        if not d: out.append(c);continue
        ini,v,f=d
        s='' if out and out[-1]=='\x00' else ov.get(i,I[ini])
        if out and out[-1]=='\x00': out.pop()
        out.append(s+V[v])
        nx=dec(chars[i+1]) if i+1<len(chars) else None
        if not f: continue
        if nx:
            ni=nx[0]
            if ni==11 and f!='ㅇ':           # liaison
                stay,mv=LIA[f]; out.append(stay); out.append(mv+'\x00'); continue
            e=END[f]
            if ni==5 and e in('k','t','p','m','ng'): ov[i+1]='n'; ni=2   # ㄹ→n after these
            if ni in(2,6):                   # before ㄴ/ㅁ: nasalize
                e={'k':'ng','t':'n','p':'m','l':'l'}.get(e,e)
                if e=='l' and ni==2: e='l'   # ㄹ+ㄴ→ll handled below
            if ni==5 and e in('n','ng','m','k','t','p'):   # +ㄹ
                if e=='n': e='l'
            if ni==18 and f in('ㄱ','ㄷ','ㅂ'): e={'ㄱ':'k','ㄷ':'t','ㅂ':'p'}[f]; ov[i+1]=''
            if f in('ㅎ','ㄶ','ㅀ') and ni in(0,3,12): e={'ㅎ':'','ㄶ':'n','ㅀ':'l'}[f]; ov[i+1]={0:'k',3:'t',12:'ch'}[ni]
            out.append(e)
        else: out.append(END[f])
    r=''.join(out).replace('\x00','')
    # initial ㄹ after ㄹ final -> l ; after other consonants -> n (rough)
    r=re.sub(r'lr','ll',r); r=re.sub(r'nr','ll',r)
    return r

SETS=[('topik1','TOPIK 1','Everyday basics: people, places, food, time and simple actions.'),
      ('topik2','TOPIK 2','Daily life: shopping, travel, health, weather and feelings.'),
      ('topik3','TOPIK 3','Independent communication: work, school, plans and opinions.'),
      ('topik4','TOPIK 4','Society, education, media and the workplace.'),
      ('topik5','TOPIK 5','Academic and professional vocabulary, abstract ideas.'),
      ('topik6','TOPIK 6','Advanced written Korean: policy, science, culture, economy.'),
      ('native','Native Korean','Idioms, colloquial speech, slang, dialect words and nuance.'),
      ('shibal','Native Shibal','Swear words, insults and rude street slang. 18+. Not part of the certificate.',True)]   # True = extra set
D=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(D,'..','www','sets')
os.makedirs(OUT,exist_ok=True)
POS=set('n v a ad pr nu de in ex id sl pa co dn pv di'.split())
index=[];seen=set();seenwp={};total=0
for sid,title,desc,*x in SETS:
    extra=bool(x and x[0])
    f=os.path.join(D,sid+'.txt')
    if not os.path.exists(f):continue
    items=[];bad=0;dup=0
    for ln,line in enumerate(open(f,encoding='utf8'),1):
        line=line.strip()
        if not line or line.startswith('#'):continue
        p=[x.strip() for x in line.split('|')]
        if len(p)!=8 or p[1] not in POS or not all(p[:5]):
            bad+=1;print(f'  ! {sid}.txt:{ln} skipped: {line[:60]}',file=sys.stderr);continue
        w,pos,en,uz,ru,de,ex,exen=p
        uz=re.sub(r"([OoGg])['’‘`]",lambda m:m.group(1)+'ʻ',uz);uz=re.sub(r"['’`]",'ʼ',uz)
        key=(w,en.lower());wp=(w,pos)
        if key in seen or seenwp.get(wp,sid)!=sid:dup+=1;continue   # homonyms OK inside a set, never repeated across sets
        seen.add(key);seenwp.setdefault(wp,sid)
        items.append({'id':f'{sid}-{len(items)+1:04d}','word':w,'pron':rom(w.replace('~','')).replace(' ',' '),'pos':pos,'en':en,'uz':uz,'ru':ru,'def':de,'ex':ex,'exEn':exen,'lv':title})
    json.dump({'id':sid,'title':title,'desc':desc,'items':items},open(os.path.join(OUT,sid+'.json'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    index.append({'id':sid,'title':title,'desc':desc,'count':len(items),'file':sid+'.json','extra':extra})
    if not extra:total+=len(items)   # certificate total = core sets only
    print(f'{title:15} {len(items):6} words'+(f'  ({bad} bad lines skipped)' if bad else '')+(f'  ({dup} duplicates skipped)' if dup else ''))
json.dump({'total':total,'sets':index},open(os.path.join(OUT,'index.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print(f'{"Total (cert)":15} {total:6}')