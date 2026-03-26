
from flask import Flask,Response,jsonify,redirect,render_template,request,send_file,session,url_for
from flask_cors import CORS
from werkzeug.security import generate_password_hash,check_password_hash
from functools import wraps
from io import BytesIO,StringIO
from datetime import datetime
from threading import Lock
from time import monotonic
from urllib import request as ureq, error as uerr, parse as uparse
import os,json,csv,uuid,qrcode

app=Flask(__name__)
CORS(app,supports_credentials=True,resources={r"/api/*":{"origins":["http://127.0.0.1:5500","http://localhost:5500","http://127.0.0.1:5501","http://localhost:5501","null"]}})
app.secret_key=os.getenv('SECRET_KEY','ev-charge-secret-key-2024')
app.config.update(SESSION_COOKIE_SAMESITE='Lax',SESSION_COOKIE_HTTPONLY=True)
GOOGLE_MAPS_API_KEY=os.getenv('GOOGLE_MAPS_API_KEY','').strip()
DEFAULT_STATION_IMAGE='/static/images/station-placeholder.svg'
def env_str(name,default=''): return os.getenv(name,default).strip()
FIREBASE_DATABASE_URL=os.getenv('FIREBASE_DATABASE_URL','').strip().rstrip('/')
FIREBASE_AUTH_TOKEN=os.getenv('FIREBASE_AUTH_TOKEN','').strip()
FIREBASE_TIMEOUT=int(os.getenv('FIREBASE_TIMEOUT','1') or '1')
FIREBASE_RETRY_COOLDOWN=int(os.getenv('FIREBASE_RETRY_COOLDOWN','60') or '60')
FIREBASE_WEB_CONFIG_RAW={"apiKey":env_str('FIREBASE_API_KEY'),"authDomain":env_str('FIREBASE_AUTH_DOMAIN'),"databaseURL":FIREBASE_DATABASE_URL,"projectId":env_str('FIREBASE_PROJECT_ID'),"storageBucket":env_str('FIREBASE_STORAGE_BUCKET'),"messagingSenderId":env_str('FIREBASE_MESSAGING_SENDER_ID'),"appId":env_str('FIREBASE_APP_ID')}
FIREBASE_WEB_CONFIG=FIREBASE_WEB_CONFIG_RAW if all(FIREBASE_WEB_CONFIG_RAW.values()) else None
_BOOT=False

class FB:
    def __init__(self,url,token='',timeout=20,local_path='ev_local_db.json'):
        base_dir=os.path.dirname(os.path.abspath(__file__))
        self.url=url; self.token=token; self.timeout=timeout; self.local_path=local_path if os.path.isabs(local_path) else os.path.join(base_dir,local_path); self._lock=Lock(); self.retry_cooldown=FIREBASE_RETRY_COOLDOWN; self._disabled_until=0.0
    def _u(self,p):
        p=str(p or '').strip('/'); url=f"{self.url}/{'%s.json'%p if p else '.json'}"
        return f"{url}?auth={uparse.quote(self.token)}" if self.token else url
    def _use_local_only(self): return FIREBASE_FORCE_LOCAL or not self.url or monotonic()<self._disabled_until
    def _disable_remote_temporarily(self): self._disabled_until=monotonic()+max(1,self.retry_cooldown)
    def _local_load(self):
        with self._lock:
            if not os.path.exists(self.local_path): return {}
            try:
                with open(self.local_path,'r',encoding='utf-8') as f: return json.load(f) or {}
            except Exception:
                return {}
    def _local_save(self,data):
        with self._lock:
            with open(self.local_path,'w',encoding='utf-8') as f: json.dump(data or {},f,indent=2)
    def _parts(self,p): return [x for x in str(p or '').strip('/').split('/') if x]
    def _local_req(self,m,p,payload=None,default=None):
        data=self._local_load(); parts=self._parts(p)
        if m=='GET':
            cur=data
            for part in parts:
                if not isinstance(cur,dict) or part not in cur: return default
                cur=cur[part]
            return cur
        if m=='PUT':
            if not parts:
                self._local_save(payload if isinstance(payload,dict) else {})
                return payload
            cur=data
            for part in parts[:-1]:
                if not isinstance(cur.get(part),dict): cur[part]={}
                cur=cur[part]
            cur[parts[-1]]=payload
            self._local_save(data)
            return payload
        if m=='PATCH':
            if not parts: return default
            cur=data
            for part in parts[:-1]:
                if not isinstance(cur.get(part),dict): cur[part]={}
                cur=cur[part]
            base=cur.get(parts[-1],{})
            if not isinstance(base,dict): base={}
            base.update(payload or {})
            cur[parts[-1]]=base
            self._local_save(data)
            return base
        if m=='DELETE':
            if not parts: return None
            cur=data
            for part in parts[:-1]:
                if not isinstance(cur,dict) or part not in cur: return None
                cur=cur[part]
            if isinstance(cur,dict): cur.pop(parts[-1],None)
            self._local_save(data)
            return None
        return default
    def req(self,m,p,payload=None,default=None):
        if self._use_local_only(): return self._local_req(m,p,payload=payload,default=default)
        data=None; headers={}
        if payload is not None: data=json.dumps(payload).encode(); headers={'Content-Type':'application/json'}
        try:
            with ureq.urlopen(ureq.Request(self._u(p),data=data,headers=headers,method=m),timeout=self.timeout) as r: body=r.read().decode().strip()
        except uerr.HTTPError as e:
            if e.code==404: return default
            if e.code in {401,403,408,409,429,500,502,503,504}:
                self._disable_remote_temporarily()
                return self._local_req(m,p,payload=payload,default=default)
            raise RuntimeError(e.read().decode(errors='ignore') or f'Firebase error {e.code}')
        except uerr.URLError as e:
            self._disable_remote_temporarily()
            return self._local_req(m,p,payload=payload,default=default)
        if not body:
            return self._local_req(m,p,payload=payload,default=default) if m=='GET' else default
        try: result=json.loads(body)
        except json.JSONDecodeError: return self._local_req(m,p,payload=payload,default=default) if m=='GET' else default
        if m=='GET':
            local=self._local_req(m,p,payload=payload,default=default)
            if result in (None,{},[]) and local not in (None,{},[]): return local
            return result
        # Mirror successful remote writes into the local fallback store.
        self._local_req(m,p,payload=payload,default=default)
        return result
    def get(self,p,d=None): return self.req('GET',p,default=d)
    def put(self,p,v): return self.req('PUT',p,payload=v)
    def patch(self,p,v): return self.req('PATCH',p,payload=v)
    def delete(self,p): return self.req('DELETE',p,default=None)
fb=FB(FIREBASE_DATABASE_URL,FIREBASE_AUTH_TOKEN,FIREBASE_TIMEOUT)

def now(): return datetime.utcnow().replace(microsecond=0).isoformat()+'Z'
def i(v,d=0):
    try: return int(v)
    except: return d
def f(v,d=0.0):
    try: return float(v)
    except: return d
def b(v,d=False):
    if isinstance(v,bool): return v
    if v in (1,'1','true','True','yes','on'): return True
    if v in (0,'0','false','False','no','off'): return False
    return d
FIREBASE_FORCE_LOCAL=b(os.getenv('FIREBASE_FORCE_LOCAL','0'),False)
def rows(name):
    data=fb.get(name,{}) or {}
    return list(data.values()) if isinstance(data,dict) else []
def next_id(name): return max((i(r.get('id')) for r in rows(name)),default=0)+1
def save(name,idv,p): fb.put(f'{name}/{idv}',p); return p
def patch(name,idv,p): fb.patch(f'{name}/{idv}',p)
def drop(name,idv): fb.delete(f'{name}/{idv}')
def one(name,fn):
    for r in rows(name):
        if fn(r): return r
    return None
def many(name,fn): return [r for r in rows(name) if fn(r)]
def sortc(x): return sorted(x,key=lambda r:str(r.get('created_at') or ''),reverse=True)
def station(s):
    s=dict(s or {}); s['id']=i(s.get('id')); s['total_ports']=i(s.get('total_ports')); s['price_per_hour']=f(s.get('price_per_hour')); s['is_active']=1 if b(s.get('is_active'),True) else 0; s['image_url']=str(s.get('image_url') or '').strip() or DEFAULT_STATION_IMAGE; return s
def user_email_value(user):
    for key in ('email','Email','mail','Mail','user_email','username','userName'):
        value=str((user or {}).get(key) or '').strip().lower()
        if value: return value
    return ''
def user_password_value(user):
    for key in ('password','Password','password_hash','passwordHash','pass','passcode'):
        value=str((user or {}).get(key) or '')
        if value: return value
    return ''
def user_by_email(email): return one('users',lambda r:user_email_value(r)==str(email or '').strip().lower())
def user_by_id(uid): return one('users',lambda r:i(r.get('id'))==i(uid))
def verify_password(user,password):
    stored=user_password_value(user)
    plain=str(password or '')
    if not stored: return False, False
    try:
        if check_password_hash(stored,plain): return True, False
    except (ValueError, TypeError):
        pass
    if stored==plain: return True, True
    return False, False
def matching_user(email,password,admin_only=False):
    email=str(email or '').strip().lower()
    candidates=[r for r in rows('users') if user_email_value(r)==email]
    if admin_only: candidates=[r for r in candidates if b(r.get('is_admin'),False)]
    for user in candidates:
        ok,needs_upgrade=verify_password(user,password)
        if ok: return user,needs_upgrade
    return (candidates[0],False) if candidates else (None,False)
def upgrade_password_if_needed(user,password,needs_upgrade):
    if not needs_upgrade or not user: return
    patch('users',i(user.get('id')),{'password':generate_password_hash(str(password or ''))})
def station_by_id(sid):
    r=one('charging_stations',lambda x:i(x.get('id'))==i(sid))
    return station(r) if r else None
def booking_by_code(code): return one('bookings',lambda r:str(r.get('booking_id') or '')==str(code or ''))
def payment_by_code(code): return one('payments',lambda r:str(r.get('payment_id') or '')==str(code or ''))
def ticket_by_code(code): return one('support_tickets',lambda r:str(r.get('ticket_id') or '')==str(code or ''))
def blockout_by_id(bid): return one('station_blockouts',lambda r:i(r.get('id'))==i(bid))
def pays_for_booking(idv): return many('payments',lambda r:i(r.get('booking_id'))==i(idv))
def blockout(station_id,day): return one('station_blockouts',lambda r:i(r.get('station_id'))==i(station_id) and str(r.get('block_date') or '')==str(day or ''))
def booked(station_id,day): return many('bookings',lambda r:i(r.get('station_id'))==i(station_id) and str(r.get('booking_date') or '')==str(day or '') and str(r.get('status') or 'confirmed')!='cancelled')
def maha(s):
    c=str(s.get('city') or '').lower(); a=str(s.get('address') or '').lower()
    return 'maharashtra' in a or c in {'mumbai','pune','nagpur','nashik','chhatrapati sambhajinagar','aurangabad','navi mumbai'}

def ensure_seed():
    global _BOOT
    if _BOOT: return
    admin_email=(os.getenv('EV_DEFAULT_ADMIN_EMAIL') or 'sny@admin.com').strip().lower(); admin_pass=os.getenv('EV_DEFAULT_ADMIN_PASSWORD') or '12345678'
    if not user_by_email(admin_email):
        uid=next_id('users'); save('users',uid,{'id':uid,'name':(os.getenv('EV_DEFAULT_ADMIN_NAME') or 'Admin').strip() or 'Admin','email':admin_email,'phone':(os.getenv('EV_DEFAULT_ADMIN_PHONE') or '9000000000').strip() or '9000000000','password':generate_password_hash(admin_pass),'created_at':now(),'is_admin':1,'is_active':1})
    if not rows('charging_stations'):
        seeds=[('Fast Charge Hub','Bandra, Mumbai, Maharashtra','Mumbai','400050',19.0760,72.8777,4,'DC Fast Charging',50,DEFAULT_STATION_IMAGE),('Swift Charge','Koregaon Park, Pune, Maharashtra','Pune','411001',18.5204,73.8567,5,'Fast Charging',45,'/static/images/pune-station.svg'),('Orange EV Point','Dharampeth, Nagpur, Maharashtra','Nagpur','440010',21.1458,79.0882,4,'Standard Charging',35,DEFAULT_STATION_IMAGE),('Goda Charge','College Road, Nashik, Maharashtra','Nashik','422005',19.9975,73.7898,4,'Smart Charging',30,DEFAULT_STATION_IMAGE),('Kamothe EV Plaza','Sector 17, Kamothe, Navi Mumbai, Maharashtra','Kamothe','410209',19.0167,73.0969,6,'DC Fast Charging',55,DEFAULT_STATION_IMAGE),('Kalamboli Charge Hub','Roadpali Junction, Kalamboli, Navi Mumbai, Maharashtra','Kalamboli','410218',19.0330,73.1053,8,'Ultra Fast Charging',60,'/static/images/kalamboli-station.svg'),('Sambhajinagar EV Square','Jalna Road, Chhatrapati Sambhajinagar, Maharashtra','Chhatrapati Sambhajinagar','431001',19.8762,75.3433,5,'Smart Charging',40,DEFAULT_STATION_IMAGE)]
        sid=next_id('charging_stations')
        for name,address,city,pincode,lat,lng,ports,ctype,price,image_url in seeds:
            save('charging_stations',sid,{'id':sid,'name':name,'address':address,'city':city,'pincode':pincode,'latitude':lat,'longitude':lng,'total_ports':ports,'charging_types':ctype,'price_per_hour':price,'image_url':image_url or DEFAULT_STATION_IMAGE,'is_active':1,'created_at':now()}); sid+=1
    _BOOT=True

def admin_required(fn):
    @wraps(fn)
    def w(*a,**k):
        if 'user_id' not in session or not session.get('is_admin'): return jsonify({'success':False,'message':'Admin access required'}),403
        return fn(*a,**k)
    return w

def parse_day(v):
    try: return datetime.strptime(str(v or '').strip(),'%Y-%m-%d').date()
    except: return None

def fallback_chat(m):
    t=str(m or '').lower()
    if 'payment' in t or 'upi' in t or 'card' in t: return 'Supported methods are UPI, card, wallet, and net banking.'
    if 'station' in t or 'nearest' in t: return 'Use the Stations page and search by city in Maharashtra.'
    if 'refund' in t or 'cancel' in t: return 'Keep your booking ID and payment reference ready for support.'
    return 'I can help with booking, payments, refunds, support, and nearby stations.'

@app.context_processor
def inject(): return {'firebase_config':FIREBASE_WEB_CONFIG}

@app.route('/')
def home(): return redirect(url_for('frontend_home'))

@app.route('/api/register',methods=['POST'])
def register():
    ensure_seed(); data=request.json or {}
    if not all([data.get('name'),data.get('email'),data.get('phone'),data.get('password')]): return jsonify({'success':False,'message':'All fields required'}),400
    email=str(data.get('email') or '').strip().lower()
    if user_by_email(email): return jsonify({'success':False,'message':'Email already registered'}),400
    uid=next_id('users'); save('users',uid,{'id':uid,'name':str(data.get('name') or '').strip(),'email':email,'phone':str(data.get('phone') or '').strip(),'password':generate_password_hash(str(data.get('password') or '')),'created_at':now(),'is_admin':0,'is_active':1})
    return jsonify({'success':True,'message':'Registration successful! Please login.'}),201

@app.route('/api/login',methods=['POST'])
def login():
    ensure_seed(); data=request.json or {}; user,needs_upgrade=matching_user(data.get('email'),data.get('password'))
    ok=bool(user) and verify_password(user,data.get('password'))[0]
    if not user or not ok: return jsonify({'success':False,'message':'Invalid credentials'}),401
    upgrade_password_if_needed(user,data.get('password'),needs_upgrade)
    if not b(user.get('is_active'),True): return jsonify({'success':False,'message':'Account is disabled. Contact support.'}),403
    session['user_id']=i(user.get('id')); session['user_name']=user.get('name'); session['is_admin']=b(user.get('is_admin'),False)
    return jsonify({'success':True,'message':'Login successful!','user':{'id':i(user.get('id')),'name':user.get('name'),'email':user.get('email'),'is_admin':1 if b(user.get('is_admin'),False) else 0}}),200

@app.route('/api/admin/login',methods=['POST'])
def admin_login():
    ensure_seed(); data=request.json or {}; user,needs_upgrade=matching_user(data.get('email'),data.get('password'),admin_only=True)
    ok=bool(user) and verify_password(user,data.get('password'))[0]
    if not user or not ok: return jsonify({'success':False,'message':'Invalid credentials'}),401
    upgrade_password_if_needed(user,data.get('password'),needs_upgrade)
    if not b(user.get('is_active'),True): return jsonify({'success':False,'message':'Account is disabled. Contact support.'}),403
    if not b(user.get('is_admin'),False): return jsonify({'success':False,'message':'Admin access required'}),403
    session['user_id']=i(user.get('id')); session['user_name']=user.get('name'); session['is_admin']=True
    return jsonify({'success':True,'message':'Admin login successful!','user':{'id':i(user.get('id')),'name':user.get('name'),'email':user.get('email'),'is_admin':1}}),200

@app.route('/api/logout',methods=['POST'])
def logout(): session.clear(); return jsonify({'success':True,'message':'Logged out successfully'}),200

@app.route('/api/user/profile',methods=['GET'])
def profile():
    ensure_seed()
    if 'user_id' not in session: return jsonify({'success':False,'message':'Not authenticated'}),401
    u=user_by_id(session['user_id'])
    if not u: return jsonify({'success':False,'message':'User not found'}),404
    return jsonify({'success':True,'user':{'id':i(u.get('id')),'name':u.get('name'),'email':u.get('email'),'phone':u.get('phone'),'is_admin':1 if b(u.get('is_admin'),False) else 0,'is_active':1 if b(u.get('is_active'),True) else 0}}),200

@app.route('/api/stations',methods=['GET'])
def get_stations():
    ensure_seed(); city=str(request.args.get('city') or '').strip().lower(); pincode=str(request.args.get('pincode') or '').strip()
    data=[station(r) for r in rows('charging_stations') if b(r.get('is_active'),True) and maha(r)]
    if city: data=[r for r in data if city in str(r.get('city') or '').lower()]
    if pincode: data=[r for r in data if pincode in str(r.get('pincode') or '')]
    return jsonify({'success':True,'stations':sortc(data)}),200

@app.route('/api/stations/<int:station_id>',methods=['GET'])
def get_station(station_id):
    ensure_seed(); s=station_by_id(station_id)
    if not s: return jsonify({'success':False,'message':'Station not found'}),404
    return jsonify({'success':True,'station':s}),200

@app.route('/api/stations/<int:station_id>/availability',methods=['GET'])
def availability(station_id):
    ensure_seed(); day=request.args.get('date')
    if not day: return jsonify({'success':False,'message':'date is required'}),400
    s=station_by_id(station_id)
    if not s: return jsonify({'success':False,'message':'Station not found'}),404
    bo=blockout(station_id,day)
    if bo: return jsonify({'success':True,'total_ports':s['total_ports'],'booked_ports':0,'available_ports':0,'date':day,'blocked':True,'block_reason':bo.get('reason') or 'Blocked by admin'}),200
    count=len(booked(station_id,day))
    return jsonify({'success':True,'total_ports':s['total_ports'],'booked_ports':count,'available_ports':max(0,s['total_ports']-count),'date':day,'blocked':False,'block_reason':None}),200
@app.route('/api/bookings',methods=['POST'])
def create_booking():
    ensure_seed()
    if 'user_id' not in session: return jsonify({'success':False,'message':'Please login first'}),401
    data=request.json or {}
    if not all([data.get('station_id'),data.get('booking_date'),data.get('start_time'),data.get('duration')]): return jsonify({'success':False,'message':'All fields required'}),400
    sid=i(data.get('station_id'),-1); dur=i(data.get('duration'),0); pm=str(data.get('payment_method') or 'card').strip().lower()
    if sid<1 or dur<=0: return jsonify({'success':False,'message':'Invalid station or duration'}),400
    if pm not in {'card','upi','wallet','netbanking','qr'}: pm='card'
    s=station_by_id(sid)
    if not s: return jsonify({'success':False,'message':'Station not found'}),404
    if blockout(sid,data['booking_date']): return jsonify({'success':False,'message':'Station is not accepting bookings for this date'}),400
    if len(booked(sid,data['booking_date']))>=s['total_ports']: return jsonify({'success':False,'message':'No slots available'}),400
    bid='EV'+str(uuid.uuid4())[:10].upper(); iid=next_id('bookings'); total=f(s.get('price_per_hour'))*dur; ts=now(); pid='PAY'+str(uuid.uuid4())[:10].upper(); payid=next_id('payments')
    save('bookings',iid,{'id':iid,'booking_id':bid,'user_id':i(session['user_id']),'station_id':sid,'booking_date':str(data.get('booking_date') or ''),'start_time':str(data.get('start_time') or ''),'duration':dur,'total_price':total,'status':'confirmed','payment_status':'pending','created_at':ts})
    save('payments',payid,{'id':payid,'payment_id':pid,'booking_id':iid,'amount':total,'payment_method':pm,'status':'pending','transaction_id':'','created_at':ts})
    return jsonify({'success':True,'message':'Booking created successfully','booking':{'booking_id':bid,'total_price':total,'payment_id':pid}}),201

@app.route('/api/bookings',methods=['GET'])
def my_bookings():
    ensure_seed()
    if 'user_id' not in session: return jsonify({'success':False,'message':'Not authenticated'}),401
    out=[]
    for bk in rows('bookings'):
        if i(bk.get('user_id'))!=i(session['user_id']): continue
        s=station_by_id(bk.get('station_id')) or {}
        row=dict(bk); row['station_name']=s.get('name',''); row['station_address']=s.get('address',''); row['price_per_hour']=s.get('price_per_hour',0); out.append(row)
    return jsonify({'success':True,'bookings':sortc(out)}),200

@app.route('/api/bookings/<booking_id>/cancel',methods=['POST'])
def cancel_booking(booking_id):
    ensure_seed()
    if 'user_id' not in session: return jsonify({'success':False,'message':'Not authenticated'}),401
    bk=booking_by_code(booking_id)
    if not bk or i(bk.get('user_id'))!=i(session['user_id']): return jsonify({'success':False,'message':'Booking not found'}),404
    if str(bk.get('status') or '')=='cancelled': return jsonify({'success':False,'message':'Booking already cancelled'}),400
    patch('bookings',i(bk.get('id')),{'status':'cancelled'})
    for p in pays_for_booking(i(bk.get('id'))): patch('payments',i(p.get('id')),{'status':'refunded'})
    return jsonify({'success':True,'message':'Booking cancelled successfully'}),200

@app.route('/api/payments/process',methods=['POST'])
def process_payment():
    ensure_seed()
    if 'user_id' not in session: return jsonify({'success':False,'message':'Not authenticated'}),401
    data=request.json or {}; p=payment_by_code(data.get('payment_id'))
    if not p: return jsonify({'success':False,'message':'Payment not found'}),404
    bk=one('bookings',lambda r:i(r.get('id'))==i(p.get('booking_id')))
    if not bk or i(bk.get('user_id'))!=i(session['user_id']): return jsonify({'success':False,'message':'Payment not found'}),404
    pm=str(data.get('payment_method') or p.get('payment_method') or 'card').strip().lower()
    if pm not in {'card','upi','wallet','netbanking','qr'}: pm='card'
    txn='TXN'+str(uuid.uuid4())[:12].upper(); patch('payments',i(p.get('id')),{'status':'completed','transaction_id':txn,'payment_method':pm}); patch('bookings',i(bk.get('id')),{'payment_status':'completed'})
    return jsonify({'success':True,'message':'Payment processed successfully','transaction_id':txn,'booking_id':bk.get('booking_id')}),200

@app.route('/api/support/tickets',methods=['POST'])
def support_create():
    ensure_seed(); data=request.json or {}
    if not all([str(data.get('name') or '').strip(),str(data.get('email') or '').strip(),str(data.get('subject') or '').strip(),str(data.get('message') or '').strip()]): return jsonify({'success':False,'message':'Name, email, subject, and message are required'}),400
    tid='TCK'+str(uuid.uuid4())[:10].upper(); iid=next_id('support_tickets')
    save('support_tickets',iid,{'id':iid,'ticket_id':tid,'booking_id':str(data.get('booking_id') or '').strip() or None,'name':str(data.get('name') or '').strip(),'email':str(data.get('email') or '').strip(),'subject':str(data.get('subject') or '').strip(),'message':str(data.get('message') or '').strip(),'status':'open','created_at':now()})
    return jsonify({'success':True,'message':'Support ticket created','ticket':{'ticket_id':tid,'status':'open'}}),201

@app.route('/api/support/lookup',methods=['GET'])
def support_lookup():
    ensure_seed(); code=str(request.args.get('booking_id') or '').strip()
    if not code: return jsonify({'success':False,'message':'booking_id is required'}),400
    bk=booking_by_code(code); s=station_by_id((bk or {}).get('station_id')) if bk else {}
    return jsonify({'success':True,'booking_found':bool(bk),'booking':None if not bk else {'booking_id':bk.get('booking_id'),'booking_date':bk.get('booking_date'),'start_time':bk.get('start_time'),'duration':i(bk.get('duration')),'status':bk.get('status'),'payment_status':bk.get('payment_status'),'total_price':f(bk.get('total_price')),'station_name':(s or {}).get('name',''),'station_city':(s or {}).get('city','')},'tickets':sortc([r for r in rows('support_tickets') if str(r.get('booking_id') or '')==code])}),200

@app.route('/api/admin/dashboard',methods=['GET'])
@admin_required
def admin_dashboard():
    ensure_seed(); ps=rows('payments'); bs=rows('bookings'); us=rows('users'); ss=rows('charging_stations'); ts=rows('support_tickets')
    return jsonify({'success':True,'stats':{'total_revenue':sum(f(p.get('amount')) for p in ps if p.get('status')=='completed'),'total_bookings':sum(1 for b0 in bs if b0.get('status')!='cancelled'),'total_users':len(us),'total_stations':sum(1 for s in ss if b(s.get('is_active'),True)),'open_support_tickets':sum(1 for t in ts if t.get('status') in {'open','in_progress'})}}),200

@app.route('/api/admin/stations',methods=['POST'])
@admin_required
def add_station():
    ensure_seed(); data=request.json or {}; sid=next_id('charging_stations')
    save('charging_stations',sid,{'id':sid,'name':str(data.get('name') or '').strip(),'address':str(data.get('address') or '').strip(),'city':str(data.get('city') or '').strip(),'pincode':str(data.get('pincode') or '').strip(),'latitude':f(data.get('latitude')),'longitude':f(data.get('longitude')),'total_ports':max(1,i(data.get('total_ports'),4)),'charging_types':str(data.get('charging_types') or '').strip(),'price_per_hour':max(0.0,f(data.get('price_per_hour'))),'image_url':str(data.get('image_url') or '').strip() or DEFAULT_STATION_IMAGE,'is_active':1,'created_at':now()})
    return jsonify({'success':True,'message':'Station added successfully'}),201

@app.route('/api/admin/stations',methods=['GET'])
@admin_required
def admin_stations():
    ensure_seed(); inc=str(request.args.get('include_inactive') or '1').strip().lower() not in {'0','false','no'}; data=[station(r) for r in rows('charging_stations')]
    if not inc: data=[r for r in data if b(r.get('is_active'),True)]
    return jsonify({'success':True,'stations':sortc(data)}),200

@app.route('/api/admin/stations/<int:station_id>',methods=['PATCH'])
@admin_required
def admin_station_update(station_id):
    ensure_seed(); s=station_by_id(station_id); data=request.json or {}
    if not s: return jsonify({'success':False,'message':'Station not found'}),404
    allowed={'name','address','city','pincode','latitude','longitude','total_ports','charging_types','price_per_hour','image_url','is_active'}; up={k:data.get(k) for k in allowed if k in data}
    if not up: return jsonify({'success':False,'message':'No changes provided'}),400
    if 'image_url' in up: up['image_url']=str(up.get('image_url') or '').strip() or DEFAULT_STATION_IMAGE
    if 'is_active' in up: up['is_active']=1 if b(up.get('is_active'),False) else 0
    if 'total_ports' in up and i(up['total_ports'],0)<1: return jsonify({'success':False,'message':'total_ports must be >= 1'}),400
    if 'price_per_hour' in up and f(up['price_per_hour'],-1)<0: return jsonify({'success':False,'message':'price_per_hour must be >= 0'}),400
    patch('charging_stations',station_id,up); return jsonify({'success':True,'message':'Station updated'}),200
@app.route('/api/admin/bookings',methods=['GET'])
@admin_required
def admin_bookings():
    ensure_seed(); out=[]
    for bk in rows('bookings'):
        u=user_by_id(bk.get('user_id')) or {}; s=station_by_id(bk.get('station_id')) or {}; row=dict(bk); row['user_name']=u.get('name',''); row['station_name']=s.get('name',''); out.append(row)
    return jsonify({'success':True,'bookings':sortc(out)}),200

@app.route('/api/admin/bookings/<booking_id>',methods=['PATCH'])
@admin_required
def admin_booking_update(booking_id):
    ensure_seed(); data=request.json or {}; bk=booking_by_code(booking_id)
    if not bk: return jsonify({'success':False,'message':'Booking not found'}),404
    up={}; st=str(data.get('status') or '').strip().lower(); pst=str(data.get('payment_status') or '').strip().lower()
    if st:
        if st not in {'confirmed','cancelled','completed'}: return jsonify({'success':False,'message':'Invalid status'}),400
        up['status']=st
    if pst:
        if pst not in {'pending','completed','refunded'}: return jsonify({'success':False,'message':'Invalid payment_status'}),400
        up['payment_status']=pst
    if not up: return jsonify({'success':False,'message':'No changes provided'}),400
    patch('bookings',i(bk.get('id')),up)
    if pst:
        for p in pays_for_booking(i(bk.get('id'))): patch('payments',i(p.get('id')),{'status':pst})
    return jsonify({'success':True,'message':'Booking updated'}),200

@app.route('/api/admin/users',methods=['GET'])
@admin_required
def admin_users():
    ensure_seed(); bs=rows('bookings'); out=[]
    for u in rows('users'):
        row={'id':i(u.get('id')),'name':u.get('name',''),'email':u.get('email',''),'phone':u.get('phone',''),'created_at':u.get('created_at',''),'is_admin':1 if b(u.get('is_admin'),False) else 0,'is_active':1 if b(u.get('is_active'),True) else 0,'bookings_count':sum(1 for bk in bs if i(bk.get('user_id'))==i(u.get('id')))}; out.append(row)
    return jsonify({'success':True,'users':sortc(out)}),200

@app.route('/api/admin/users/<int:user_id>',methods=['PATCH'])
@admin_required
def admin_user_update(user_id):
    ensure_seed(); u=user_by_id(user_id); data=request.json or {}
    if not u: return jsonify({'success':False,'message':'User not found'}),404
    up={}
    if 'is_admin' in data: up['is_admin']=1 if b(data.get('is_admin'),False) else 0
    if 'is_active' in data: up['is_active']=1 if b(data.get('is_active'),False) else 0
    if not up: return jsonify({'success':False,'message':'No changes provided'}),400
    if user_id==session.get('user_id') and up.get('is_admin')==0: return jsonify({'success':False,'message':'You cannot remove your own admin access'}),400
    if user_id==session.get('user_id') and up.get('is_active')==0: return jsonify({'success':False,'message':'You cannot disable your own account'}),400
    patch('users',user_id,up); return jsonify({'success':True,'message':'User updated'}),200

@app.route('/api/admin/blockouts',methods=['GET'])
@admin_required
def admin_blockouts():
    ensure_seed(); sid=request.args.get('station_id'); day=request.args.get('date'); out=[]
    for r in rows('station_blockouts'):
        if sid and i(r.get('station_id'))!=i(sid): continue
        if day and str(r.get('block_date') or '')!=str(day): continue
        s=station_by_id(r.get('station_id')) or {}; row=dict(r); row['station_name']=s.get('name',''); out.append(row)
    out=sorted(out,key=lambda r:(str(r.get('block_date') or ''),str(r.get('created_at') or '')),reverse=True)
    return jsonify({'success':True,'blockouts':out}),200

@app.route('/api/admin/blockouts',methods=['POST'])
@admin_required
def admin_blockout_create():
    ensure_seed(); data=request.json or {}; sid=i(data.get('station_id'),-1); day=str(data.get('block_date') or '').strip(); reason=str(data.get('reason') or '').strip()
    if sid<1: return jsonify({'success':False,'message':'Invalid station_id'}),400
    if not day: return jsonify({'success':False,'message':'block_date is required'}),400
    if not station_by_id(sid): return jsonify({'success':False,'message':'Station not found'}),404
    if blockout(sid,day): return jsonify({'success':False,'message':'Blockout already exists for this station/date'}),409
    bid=next_id('station_blockouts'); save('station_blockouts',bid,{'id':bid,'station_id':sid,'block_date':day,'reason':reason or None,'created_at':now()})
    return jsonify({'success':True,'message':'Blockout created'}),201

@app.route('/api/admin/blockouts/<int:blockout_id>',methods=['DELETE'])
@admin_required
def admin_blockout_delete(blockout_id):
    ensure_seed()
    if not blockout_by_id(blockout_id): return jsonify({'success':False,'message':'Blockout not found'}),404
    drop('station_blockouts',blockout_id); return jsonify({'success':True,'message':'Blockout deleted'}),200

@app.route('/api/admin/reports/summary',methods=['GET'])
@admin_required
def admin_report_summary():
    ensure_seed(); fd=parse_day(request.args.get('from')); td=parse_day(request.args.get('to'))
    if not fd or not td: return jsonify({'success':False,'message':'from and to are required (YYYY-MM-DD)'}),400
    if fd>td: return jsonify({'success':False,'message':'from must be <= to'}),400
    bks=[bk for bk in rows('bookings') if fd.isoformat()<=str(bk.get('booking_date') or '')<=td.isoformat()]
    pmap={i(p.get('booking_id')):p for p in rows('payments')}; total=len(bks); canc=sum(1 for bk in bks if bk.get('status')=='cancelled'); rev=sum(f((pmap.get(i(bk.get('id'))) or {}).get('amount')) for bk in bks if (pmap.get(i(bk.get('id'))) or {}).get('status')=='completed')
    by_day={}; by_station={}
    for bk in bks:
        d=str(bk.get('booking_date') or ''); p=pmap.get(i(bk.get('id'))) or {}; s=station_by_id(bk.get('station_id')) or {}
        by_day.setdefault(d,{'day':d,'bookings':0,'revenue':0}); by_day[d]['bookings']+=1; by_day[d]['revenue']+=f(p.get('amount')) if p.get('status')=='completed' else 0
        sid=i(s.get('id')); by_station.setdefault(sid,{'station_id':sid,'station_name':s.get('name',''),'bookings':0,'revenue':0}); by_station[sid]['bookings']+=1; by_station[sid]['revenue']+=f(p.get('amount')) if p.get('status')=='completed' else 0
    return jsonify({'success':True,'range':{'from':fd.isoformat(),'to':td.isoformat()},'summary':{'total_bookings':total,'cancelled_bookings':canc,'revenue_total':rev},'by_day':[by_day[k] for k in sorted(by_day.keys())],'by_station':sorted(by_station.values(),key=lambda r:r['revenue'],reverse=True)[:25]}),200

@app.route('/api/admin/reports/bookings.csv',methods=['GET'])
@admin_required
def admin_report_csv():
    ensure_seed(); fd=parse_day(request.args.get('from')); td=parse_day(request.args.get('to'))
    if not fd or not td: return jsonify({'success':False,'message':'from and to are required (YYYY-MM-DD)'}),400
    if fd>td: return jsonify({'success':False,'message':'from must be <= to'}),400
    out=[]
    for bk in rows('bookings'):
        day=str(bk.get('booking_date') or '')
        if not(fd.isoformat()<=day<=td.isoformat()): continue
        u=user_by_id(bk.get('user_id')) or {}; s=station_by_id(bk.get('station_id')) or {}
        out.append([bk.get('booking_id',''),u.get('name',''),u.get('email',''),s.get('name',''),bk.get('booking_date',''),bk.get('start_time',''),i(bk.get('duration')),f(bk.get('total_price')),bk.get('status',''),bk.get('payment_status',''),bk.get('created_at','')])
    buf=StringIO(); w=csv.writer(buf); w.writerow(['booking_id','user_name','user_email','station_name','booking_date','start_time','duration','total_price','status','payment_status','created_at'])
    for r in out: w.writerow(r)
    fn=f"bookings_{fd.isoformat()}_to_{td.isoformat()}.csv"
    return Response(buf.getvalue(),mimetype='text/csv',headers={'Content-Disposition':f'attachment; filename="{fn}"'})

@app.route('/api/admin/support/tickets',methods=['GET'])
@admin_required
def admin_support():
    ensure_seed(); status=str(request.args.get('status') or '').strip().lower(); valid={'open','in_progress','resolved','closed'}
    if status and status not in valid: return jsonify({'success':False,'message':'Invalid status filter'}),400
    data=rows('support_tickets'); data=[r for r in data if not status or str(r.get('status') or '')==status]
    return jsonify({'success':True,'tickets':sortc(data)}),200

@app.route('/api/admin/support/tickets/<ticket_id>',methods=['PATCH'])
@admin_required
def admin_support_update(ticket_id):
    ensure_seed(); data=request.json or {}; status=str(data.get('status') or '').strip().lower()
    if status not in {'open','in_progress','resolved','closed'}: return jsonify({'success':False,'message':'Invalid status value'}),400
    t=ticket_by_code(ticket_id)
    if not t: return jsonify({'success':False,'message':'Ticket not found'}),404
    patch('support_tickets',i(t.get('id')),{'status':status}); return jsonify({'success':True,'message':'Ticket updated successfully','ticket':{'ticket_id':ticket_id,'status':status}}),200

@app.route('/api/chatbot',methods=['POST'])
def chatbot():
    data=request.json or {}; msg=str(data.get('message') or '').strip()
    if not msg: return jsonify({'success':False,'message':'Message is required'}),400
    return jsonify({'success':True,'reply':fallback_chat(msg),'source':'fallback'}),200

@app.route('/api/firebase/config',methods=['GET'])
def firebase_config(): return jsonify({'success':True,'config':FIREBASE_WEB_CONFIG,'enabled':bool(FIREBASE_WEB_CONFIG)}),200

@app.route('/frontend/home')
def frontend_home(): ensure_seed(); return render_template('index-full.html',stations=[station(r) for r in rows('charging_stations') if b(r.get('is_active'),True) and maha(r)][:6])
@app.route('/frontend/stations')
def frontend_stations(): ensure_seed(); return render_template('stations-full.html',stations=[station(r) for r in rows('charging_stations') if b(r.get('is_active'),True) and maha(r)])
@app.route('/frontend/booking')
def frontend_booking(): return redirect(url_for('frontend_login')) if 'user_id' not in session else render_template('booking-full.html')
@app.route('/frontend/search')
def frontend_search(): return render_template('search-full.html',google_maps_api_key=GOOGLE_MAPS_API_KEY)
@app.route('/frontend/bookings')
def frontend_bookings(): return redirect(url_for('frontend_login')) if 'user_id' not in session else render_template('bookings-full.html')
@app.route('/frontend/support')
def frontend_support(): return redirect(url_for('frontend_login')) if 'user_id' not in session else render_template('support-full.html')
@app.route('/frontend/login')
def frontend_login(): return render_template('login-full.html')
@app.route('/frontend/admin-login')
def frontend_admin_login(): return render_template('admin-login-full.html')
@app.route('/frontend/register')
def frontend_register(): return render_template('register-full.html')
@app.route('/frontend/payment')
def frontend_payment(): return redirect(url_for('frontend_login')) if 'user_id' not in session else render_template('payment-full.html')
@app.route('/frontend/admin')
def frontend_admin(): return redirect(url_for('frontend_admin_login')) if 'user_id' not in session or not session.get('is_admin') else render_template('admin-full.html')

@app.route('/api/qr/<booking_id>')
def generate_qr(booking_id):
    try:
        qr=qrcode.QRCode(version=1,box_size=10,border=5); qr.add_data(f'Booking ID: {booking_id}'); qr.make(fit=True)
        try:
            from qrcode.image.pil import PilImage
            img=qr.make_image(image_factory=PilImage,fill_color='black',back_color='white'); bio=BytesIO(); img.save(bio,'PNG'); bio.seek(0); return send_file(bio,mimetype='image/png')
        except Exception:
            from qrcode.image.svg import SvgImage
            img=qr.make_image(image_factory=SvgImage); bio=BytesIO(); img.save(bio); bio.seek(0); return send_file(bio,mimetype='image/svg+xml')
    except Exception as e:
        return jsonify({'success':False,'message':str(e)}),500

@app.route('/firebase.js')
def firebase_js_file(): return send_file('firebase.js', mimetype='application/javascript')

if __name__=='__main__':
    port=int(str(os.getenv('EV_PORT') or os.getenv('PORT') or '5000').strip() or '5000'); dbg=str(os.getenv('EV_DEBUG') or '').strip().lower(); debug=dbg in {'1','true','yes'} if dbg else False; rel=str(os.getenv('EV_RELOAD') or '').strip().lower(); use_reloader=rel in {'1','true','yes'} if rel else debug
    app.run(debug=debug,use_reloader=use_reloader,port=port)

