import hashlib,hmac,os,secrets,time,re,sqlite3
from http.cookies import SimpleCookie
class AccountError(Exception): pass
def check(ok,text):
    if not ok: raise AccountError(text)
def init(db):
    db.executescript("""
    CREATE TABLE IF NOT EXISTS profiles(email TEXT PRIMARY KEY,display TEXT,salt BLOB,hash BLOB,owner TEXT UNIQUE);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,email TEXT,expires INTEGER);
    CREATE TABLE IF NOT EXISTS attempts(email TEXT,at INTEGER);
    """)
def account(handler,db,d):
    action=d['action']
    now=int(time.time())
    c=SimpleCookie()
    c.load(handler.headers.get('Cookie',''))
    token=c['reel_id'].value if 'reel_id' in c else ''
    digest=hashlib.sha256(token.encode()).hexdigest()
    profile=db.execute("SELECT profiles.email,display,owner FROM profiles JOIN sessions USING(email) WHERE id=? AND expires>?",(digest,now)).fetchone()
    if action=='logout':
        db.execute("DELETE FROM sessions WHERE id=?",(digest,))
        handler.cookie='reel_id=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0'
        return {}
    if action in ('login','signup'):
        email=d['email'].strip().lower()
        name=d.get('name','').strip()
        pw=d['password']
        check(isinstance(pw,str) and 8<=len(pw)<=128 and len(email)<=150 and re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email),'Enter a valid email and at least 8 password characters.')
        db.execute('DELETE FROM attempts WHERE at<?',(now-300,))
        check(db.execute('SELECT count(*) FROM attempts WHERE email=?',(email,)).fetchone()[0]<10,'Too many attempts. Try again in five minutes.')
        db.execute('INSERT INTO attempts VALUES(?,?)',(email,now))
        db.commit()
        r=db.execute('SELECT display,salt,hash,owner FROM profiles WHERE email=?',(email,)).fetchone()
        salt=r[1] if r else os.urandom(16)
        hashed=hashlib.pbkdf2_hmac('sha256',pw.encode(),salt,600000)
        if action=='signup':
            check(1<=len(name)<=40,'Please enter your name.')
            check(not r,'Email already registered. Sign in instead.')
            owner='member-'+secrets.token_hex(20)
            try:db.execute('INSERT INTO profiles VALUES(?,?,?,?,?)',(email,name,salt,hashed,owner))
            except sqlite3.IntegrityError:raise AccountError('Email already registered.')
        else:
            check(r and hmac.compare_digest(r[2],hashed),'Email or password incorrect.')
            name,owner=r[0],r[3]
        token=secrets.token_hex(32)
        db.execute('DELETE FROM sessions WHERE expires<=? OR id=?',(now,digest))
        db.execute('INSERT INTO sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),email,now+2592000))
        secure='' if handler.headers.get('Host','').split(':')[0] in ('localhost','127.0.0.1') else '; Secure'
        handler.cookie='reel_id='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000'+secure
        profile=(email,name,owner)
    if action=='edit':
        name=d['name'].strip()
        check(profile and 1<=len(name)<=40,'Sign in and enter your name.')
        db.execute('UPDATE profiles SET display=? WHERE email=?',(name,profile[0]))
        profile=(profile[0],name,profile[2])
    if action in ('signup','login','me','edit'):
        return dict(email=profile[0],name=profile[1]) if profile else {}
    if d.get('member'):
        check(profile and profile[0]==d['member'],'Session expired. Sign in again.')
        d['key']=profile[2]
    else:
        check(re.fullmatch('[a-f0-9]{32}',d['key']),'Invalid guest.')
    return None
