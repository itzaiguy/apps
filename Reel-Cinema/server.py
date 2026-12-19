"""Reel test cinema. Python 3.10+ with the IANA timezone database."""
import auth
import json,secrets,sqlite3,os,time,re
from datetime import datetime
from zoneinfo import ZoneInfo
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from contextlib import closing
ROOT=Path(__file__).resolve().parent
DB=ROOT/'cinema.db'
with sqlite3.connect(DB) as conn:
    auth.init(conn)
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY, owner TEXT, showing TEXT, data TEXT, cancelled INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS shows ON bookings(showing,cancelled);
    CREATE INDEX IF NOT EXISTS users ON bookings(owner);
    CREATE TABLE IF NOT EXISTS holds(owner TEXT PRIMARY KEY, showing TEXT, seats TEXT, expires INTEGER);
    """)
def require(ok,msg='Invalid request'):
    if not ok: raise ValueError(msg)

def execute(db,d):
    now=int(time.time())
    uid=d['key']
    action=d['action']
    db.execute('BEGIN IMMEDIATE')
    db.execute('DELETE FROM holds WHERE expires<=?',(now,))
    if action=='wallet':
        return [dict(json.loads(data),cancelled=bool(c)) for data,c in db.execute('SELECT data,cancelled FROM bookings WHERE owner=? ORDER BY rowid DESC',(uid,))]
    if action=='cancel':
        row=db.execute('SELECT data FROM bookings WHERE owner=? AND id=?',(uid,d['id'])).fetchone()
        require(row and json.loads(row[0])['start']>now,'This booking can no longer be cancelled.')
        db.execute('UPDATE bookings SET cancelled=1 WHERE owner=? AND id=?',(uid,d['id']))
        return {}
    if action=='release':
        db.execute('DELETE FROM holds WHERE owner=?',(uid,))
        return {}
    show=d['show']
    m,v,date,k=show.split('/')
    require(m in ('0','1','2','3','4','5','6','7','9','11'))
    require(v in ('0','1','2') and k in ('0','1','2','3') and str(int(m))==m and len(date)==10)
    slot=[11,14,17,20][int(k)]
    start=int(datetime.strptime(date,'%Y-%m-%d').replace(hour=slot,minute=[0,15,30][int(v)],tzinfo=ZoneInfo('America/New_York')).timestamp())
    require(datetime.fromtimestamp(start,ZoneInfo('America/New_York')).strftime('%Y-%m-%d')==date)
    require(0<start-now<=8*86400,'Choose a future show within the next week.')
    taken=set()
    for data, in db.execute('SELECT data FROM bookings WHERE showing=? AND cancelled=0',(show,)):
        taken.update(json.loads(data)['seats'])
    for data, in db.execute('SELECT seats FROM holds WHERE showing=? AND owner!=?',(show,uid)):
        taken.update(json.loads(data))
    if action=='map':return list(taken)
    seats=d['seats']
    require(isinstance(seats,list) and 1<=len(seats)<=8 and len(set(seats))==len(seats))
    require(all(re.fullmatch('[A-G][1-8]',s) for s in seats))
    require(not taken.intersection(seats),'A seat was just taken. Please choose again.')
    if action=='hold':
        expires=min(start,now+300)
        db.execute('INSERT OR REPLACE INTO holds VALUES(?,?,?,?)',(uid,show,json.dumps(seats),expires))
        return {'expires':expires}
    require(action=='book')
    row=db.execute('SELECT seats FROM holds WHERE owner=? AND showing=?',(uid,show)).fetchone()
    require(row and json.loads(row[0])==seats,'Seat hold expired. Please choose your seats again.')
    snacks=d['snacks']
    require(len(snacks)==3 and all(type(n)==int and 0<=n<=8 for n in snacks))
    total=sum([10,13,15][int(v)]+(3 if s[0] in 'FG' else 0) for s in seats)+sum(n*p for n,p in zip(snacks,[6,4,8]))
    order=dict(id=secrets.token_hex(6).upper(),show=show,start=start,seats=seats,snacks=snacks,total=total,cancelled=False)
    db.execute('INSERT INTO bookings VALUES(?,?,?,?,0)',(order['id'],uid,show,json.dumps(order)))
    db.execute('DELETE FROM holds WHERE owner=?',(uid,))
    return order

class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.apk':'application/vnd.android.package-archive','.webmanifest':'application/manifest+json'}
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'web'),**kw)
    def end_headers(self):
        if getattr(self,'cookie',None):self.send_header('Set-Cookie',self.cookie)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        super().end_headers()
    def do_POST(self):
        try:
            size=int(self.headers.get('Content-Length',0))
            require(self.path=='/api' and 0<size<4096 and self.headers.get_content_type()=='application/json')
            d=json.loads(self.rfile.read(size))
            with closing(sqlite3.connect(DB)) as db, db:
                result=auth.account(self,db,d)
                if result is None: result=execute(db,d)
            status=200
        except auth.AccountError as e:
            status=403
            result={"error":str(e)}
        except (ValueError,KeyError,TypeError,IndexError,AttributeError) as e:
            status=409
            result={'error':str(e) if type(e)==ValueError and str(e).startswith(('Seat ','A seat','This booking','Choose a future')) else 'Invalid request.'}
        body=json.dumps(result).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
if __name__=='__main__':
    ThreadingHTTPServer(('0.0.0.0',int(os.getenv('PORT',3000))),Handler).serve_forever()
