import { useEffect, useRef, useState } from 'react';

const api = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'অনুরোধ ব্যর্থ হয়েছে');
  return data;
};

const GEO = {
  রাজশাহী: { রাজশাহী: { পবা: ['হরিয়ান', 'দামকুড়া'], গোদাগাড়ী: ['রিশিকুল', 'মাটিকাটা'] }, বগুড়া: { শেরপুর: ['কুসুম্বী', 'গারীদহ'] } },
  রংপুর: { ঠাকুরগাঁও: { 'ঠাকুরগাঁও সদর': ['রুহিয়া', 'জগন্নাথপুর', 'বালিয়া'], পীরগঞ্জ: ['ভোমরাদহ', 'বৈরচুনা'] }, রংপুর: { 'রংপুর সদর': ['হরিদেবপুর'] } },
  ঢাকা: { ঢাকা: { সাভার: ['আশুলিয়া', 'বিরুলিয়া'] }, গাজীপুর: { 'গাজীপুর সদর': ['বাড়িয়া', 'মির্জাপুর'] } },
  চট্টগ্রাম: { চট্টগ্রাম: { হাটহাজারী: ['ফরহাদাবাদ', 'ধলই'] }, কুমিল্লা: { 'কুমিল্লা সদর': ['কালীরবাজার'] } },
  খুলনা: { যশোর: { 'যশোর সদর': ['ইছালী'] } }, সিলেট: { সিলেট: { 'সিলেট সদর': ['জালালাবাদ'] } },
  বরিশাল: { বরিশাল: { 'বরিশাল সদর': ['চরমোনাই'] } }, ময়মনসিংহ: { ময়মনসিংহ: { ত্রিশাল: ['ধানীখোলা'] } }
};

const roleLabels = { admin: 'এডমিন (পূর্ণ এক্সেস)', leader: 'ইউনিট লিডার', member: 'সদস্য' };
const bn = (value) => String(value).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[digit]);

function Stat({ label, value, accent = false }) {
  return <div className="stat-card"><span>{label}</span><strong className={accent ? 'accent' : ''}>{value}</strong></div>;
}

function AccessDenied({ text, onLogin, onHome }) {
  return <section className="access-card">
    <div className="lock-icon">🔒</div><h1>এই পাতায় প্রবেশের অনুমতি প্রয়োজন</h1>
    <p>{text}</p><div className="button-row"><button onClick={onLogin}>লগইন পাতায় যান</button><button className="secondary" onClick={onHome}>হোমে ফিরুন</button></div>
  </section>;
}

export default function App() {
  const [page, setPage] = useState(location.hash.slice(1) || 'home');
  const [history, setHistory] = useState(['home']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [user, setUser] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem('zcf-theme') === 'dark');
  const [authTab, setAuthTab] = useState('login');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [callModal, setCallModal] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [elections, setElections] = useState([]);
  const [myVotes, setMyVotes] = useState([]);
  const [adminData, setAdminData] = useState(null);
  const [notices, setNotices] = useState([
    { _id: 'n1', title: 'সকল সদস্যের প্রোফাইল ও মোবাইল নম্বর হালনাগাদ করার অনুরোধ করা হচ্ছে।', date: '৩০ ডিসেম্বর ২০২৬', tag: 'জরুরি' },
    { _id: 'n2', title: 'মোবাইল ও কম্পিউটারের জন্য নতুন নেভিগেশন ও হোম ড্যাশবোর্ড চালু হয়েছে।', date: '২৮ ডিসেম্বর ২০২৬', tag: 'আপডেট' },
    { _id: 'n3', title: 'আগামী সাংগঠনিক নির্বাচন ও মতামত জরিপের সময়সূচি শীঘ্রই ঘোষণা করা হবে।', date: '২৫ ডিসেম্বর ২০২৬', tag: 'নির্বাচন' }
  ]);
  const toastTimer = useRef(null);

  const showToast = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('zcf-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    const onHash = () => setPage(location.hash.slice(1) || 'home');
    addEventListener('hashchange', onHash);
    api('/api/me').then(({ user }) => setUser(user)).catch(() => setUser(null));
    api('/api/notices').then(({ notices }) => { if (notices?.length) setNotices(notices); }).catch(() => {});
    return () => removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (page === 'mypage' && user) api('/api/dashboard').then(setDashboard).catch(() => {});
    if (page === 'election' && user) api('/api/elections').then((data) => { setElections(data.elections); setMyVotes(data.votes); }).catch(() => {});
    if (page === 'admin' && user && ['admin', 'leader'].includes(user.role)) api('/api/admin/data').then(setAdminData).catch((error) => showToast(error.message));
  }, [page, user]);

  const navigate = (next) => {
    if (!next) return;
    if (next === 'mypage' && !user) next = 'login';
    if (next === 'election' && !user) next = 'login';
    if (next === 'admin' && user && !['admin', 'leader'].includes(user.role)) next = 'login';
    const nextHistory = history.slice(0, historyIndex + 1);
    if (history[historyIndex] !== next) {
      nextHistory.push(next);
      setHistory(nextHistory);
      setHistoryIndex(nextHistory.length - 1);
    }
    location.hash = next;
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const back = () => {
    if (historyIndex > 0) {
      const index = historyIndex - 1;
      setHistoryIndex(index);
      navigateFromHistory(history[index]);
    }
  };
  const forward = () => {
    if (historyIndex < history.length - 1) {
      const index = historyIndex + 1;
      setHistoryIndex(index);
      navigateFromHistory(history[index]);
    }
  };
  const navigateFromHistory = (next) => {
    location.hash = next;
    setPage(next);
  };

  const login = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(values) });
      setUser(data.user);
      showToast('সফলভাবে লগইন হয়েছে');
      navigate(data.user.role === 'admin' ? 'admin' : 'mypage');
    } catch (error) { showToast(error.message); } finally { setBusy(false); }
  };

  const register = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const form = event.currentTarget;
      const values = Object.fromEntries(new FormData(form));
      if (values.password !== values.password2) throw new Error('পাসওয়ার্ড দুই ঘরে একই হতে হবে');
      const readImage = (file) => file ? new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      }) : Promise.resolve('');
      const [frontImage, backImage] = await Promise.all([readImage(form.elements.front.files[0]), readImage(form.elements.back.files[0])]);
      const data = await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ ...values, country: 'বাংলাদেশ', frontImage, backImage }) });
      setUser(data.user);
      showToast('রেজিস্ট্রেশন সফল');
      navigate('mypage');
    } catch (error) { showToast(error.message); } finally { setBusy(false); }
  };

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST', body: '{}' }).catch(() => {});
    setUser(null);
    navigate('home');
  };

  const Home = () => (
    <section className="page-enter">
      <div className="hero">
        <div><span className="eyebrow">জিয়া সাইবার ফোর্স — অফিসিয়াল পোর্টাল</span>
          <h1>সহজ, নিরাপদ ও সবার জন্য পাঠযোগ্য <em>ZCF নেটওয়ার্ক</em></h1>
          <p>সংগঠনের সর্বশেষ ঘোষণা, সদস্য সেবা, নির্বাচন ও জরুরি যোগাযোগ — সব তথ্য এখন এক পাতাতেই।</p>
          <div className="button-row">
            <button onClick={() => navigate(user ? 'mypage' : 'login')}>{user ? 'আমার পাতায় যান' : 'লগইন / রেজিস্ট্রেশন'}</button>
            <button className="outline" onClick={() => navigate('contact')}>জরুরি যোগাযোগ</button>
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <Stat label="নিবন্ধিত সদস্য" value={bn(dashboard?.rankCount || 1)} accent />
        <Stat label="সক্রিয় নোটিশ" value={bn(notices.length)} />
        <Stat label="চলমান নির্বাচন" value={bn(elections.length)} accent />
        <Stat label="আমাদের লক্ষ্য" value="একতা" />
      </div>
      <h2 className="section-title">দ্রুত প্রবেশ করুন</h2>
      <div className="quick-grid">
        {[
          ['mypage', '👤', 'আমার পাতা', 'সদস্য প্রোফাইল ও নিজস্ব তথ্য'],
          ['election', '🗳️', 'নির্বাচন ও জরিপ', 'সক্রিয় ভোটে অংশ নিন'],
          ['admin', '🛡️', 'এডমিন ও লিডার', 'সদস্য ও নির্বাচনের ব্যবস্থাপনা'],
          ['contact', '📞', 'যোগাযোগ ও সহায়তা', 'হেল্পলাইন ও সরাসরি ফোন']
        ].map(([key, icon, title, text]) => <button className="quick-card" key={key} onClick={() => navigate(key)}><span className="quick-icon">{icon}</span><strong>{title}</strong><small>{text}</small></button>)}
      </div>
      <div className="home-columns">
        <div className="surface notice-board"><div className="surface-head"><h2>সর্বশেষ নোটিশ বোর্ড</h2><small>সবার জন্য উন্মুক্ত</small></div>
          {notices.map((notice) => <article key={notice._id || notice.id} className="notice"><div><span className="tag">{notice.tag}</span><small>{notice.date}</small></div><p>{notice.title}</p></article>)}
        </div>
        <div className="surface policy"><h2>আমাদের লক্ষ্য ও এক্সেস নীতি</h2>
          <ul><li><span>✓</span> সাধারণ সদস্য: নিজস্ব পাতা ও নির্বাচনে অংশগ্রহণ</li><li><span>✓</span> ইউনিট লিডার: নিজ ইউনিট যাচাই</li><li><span>✓</span> এডমিন: অনুমোদন ও নোটিশ প্রকাশ</li></ul>
        </div>
      </div>
    </section>
  );

  const Login = () => (
    <section className="auth-card">
      <div className="auth-logo"><img src="/zcf-logo.jpg" alt="ZCF" /></div>
      <h1>{authTab === 'login' ? 'লগইন করুন' : 'নতুন রেজিস্ট্রেশন'}</h1>
      <div className="auth-tabs"><button className={authTab === 'login' ? 'active' : ''} onClick={() => setAuthTab('login')}>লগইন</button><button className={authTab === 'register' ? 'active' : ''} onClick={() => setAuthTab('register')}>রেজিস্ট্রেশন</button></div>
      {authTab === 'login' ? <form onSubmit={login}>
        <label>এনআইডি অথবা মোবাইল নম্বর<input name="id" required placeholder="01700000001 / NID নম্বর" /></label>
        <label>পাসওয়ার্ড<input name="password" type="password" required placeholder="পাসওয়ার্ড লিখুন" /></label>
        <button disabled={busy}>{busy ? 'অপেক্ষা...' : 'লগইন করুন'}</button>
      </form> : <RegisterForm />}
    </section>
  );

  const RegisterForm = () => {
    const [division, setDivision] = useState('');
    const [district, setDistrict] = useState('');
    const [upazila, setUpazila] = useState('');
    const districtList = GEO[division] || {};
    const upazilaList = districtList[district] || {};
    return <form onSubmit={register}>
      <label>পূর্ণ নাম<input name="name" required placeholder="আপনার নাম লিখুন" /></label>
      <label>এনআইডি<input name="nid" required placeholder="এনআইডি নম্বর" /></label>
      <label>মোবাইল<input name="mobile" required placeholder="01XXXXXXXXX" /></label>
      <div className="form-grid">
        <select name="division" value={division} onChange={(event) => { setDivision(event.target.value); setDistrict(''); setUpazila(''); }} required><option value="">বিভাগ</option>{Object.keys(GEO).map((item) => <option key={item}>{item}</option>)}</select>
        <select name="district" value={district} onChange={(event) => { setDistrict(event.target.value); setUpazila(''); }} required><option value="">জেলা</option>{Object.keys(districtList).map((item) => <option key={item}>{item}</option>)}</select>
        <select name="upazila" value={upazila} onChange={(event) => setUpazila(event.target.value)} required><option value="">উপজেলা</option>{Object.keys(upazilaList).map((item) => <option key={item}>{item}</option>)}</select>
        <select name="union" required><option value="">ইউনিয়ন</option>{(upazilaList[upazila] || []).map((item) => <option key={item}>{item}</option>)}</select>
      </div>
      <label>পাসওয়ার্ড<input name="password" type="password" minLength="6" required /></label>
      <label>পাসওয়ার্ড আবার<input name="password2" type="password" required /></label>
      <div className="form-grid"><label>এনআইডি সামনের ছবি<input name="front" type="file" accept="image/*" /></label><label>এনআইডি পেছনের ছবি<input name="back" type="file" accept="image/*" /></label></div>
      <button disabled={busy}>{busy ? 'নিবন্ধন হচ্ছে...' : 'রেজিস্ট্রেশন সম্পন্ন করুন'}</button>
    </form>;
  };

  const DashboardPage = () => {
    if (!user) return <AccessDenied text="“আমার পাতা” দেখতে অনুগ্রহ করে লগইন করুন।" onLogin={() => navigate('login')} onHome={() => navigate('home')} />;
    const posts = dashboard?.posts || [];
    const today = new Date().toLocaleDateString('en-CA');
    const todayPosts = posts.filter((post) => post.date === today);
    const submitPost = async (event) => {
      event.preventDefault();
      try {
        const values = Object.fromEntries(new FormData(event.currentTarget));
        await api('/api/posts', { method: 'POST', body: JSON.stringify(values) });
        event.currentTarget.reset();
        setDashboard(await api('/api/dashboard'));
        showToast('পোস্ট জমা হয়েছে');
      } catch (error) { showToast(error.message); }
    };
    return <section className="page-enter"><div className="profile-card"><img src="/zcf-logo.jpg" alt="ZCF" /><div><h1>{user.name}</h1><p>{[user.district, user.upazila, user.union].filter(Boolean).join(', ')}</p><span className="tag">{roleLabels[user.role] || 'সদস্য'}</span></div></div>
      <div className="stats-grid"><Stat label="আজকের পোস্ট" value={bn(todayPosts.length)} accent /><Stat label="মোট স্কোর" value={bn(dashboard?.totalScore || posts.length * 10)} /></div>
      <div className="surface"><h2>আজকের পোস্ট জমা দিন</h2><form onSubmit={submitPost}><div className="form-grid"><select name="platform">{['Facebook', 'YouTube', 'X', 'Instagram', 'TikTok', 'অন্যান্য'].map((item) => <option key={item}>{item}</option>)}</select><input name="link" type="url" required placeholder="পোস্টের লিংক" /></div><textarea name="text" required placeholder="পোস্টে কী লিখেছেন" /><button>পোস্ট জমা দিন</button></form></div>
    </section>;
  };

  const ElectionPage = () => {
    if (!user) return <AccessDenied text="নির্বাচন ও জরিপে অংশ নিতে আগে লগইন করুন।" onLogin={() => navigate('login')} onHome={() => navigate('home')} />;
    const vote = async (electionId, cand) => {
      if (!confirm(`${cand}-কে ভোট দেবেন?`)) return;
      try { await api(`/api/elections/${electionId}/vote`, { method: 'POST', body: JSON.stringify({ cand }) }); showToast('আপনার ভোট জমা হয়েছে'); setElections((await api('/api/elections')).elections); }
      catch (error) { showToast(error.message); }
    };
    return <section className="page-enter election-page"><div className="surface"><h1>নির্বাচন ও মতামত জরিপ</h1><p>নিবন্ধিত সদস্য হিসেবে নিচের নির্বাচনে অংশ নিন।</p></div>
      {elections.map((election) => { const myVote = myVotes.find((vote) => vote.eid === election._id); return <div className="surface election-card" key={election._id}><h2>{election.title}</h2>{myVote ? <p className="voted">আপনি ভোট দিয়েছেন: <strong>{myVote.cand}</strong></p> : election.open ? election.cands.map((cand) => <button className="vote-option" key={cand} onClick={() => vote(election._id, cand)}>{cand}-কে ভোট দিন</button>) : <p>ভোট গ্রহণ বন্ধ</p>}</div>; })}
      {!elections.length && <div className="surface">কোনো নির্বাচন উপলব্ধ নেই</div>}
    </section>;
  };

  const AdminPage = () => {
    if (!user) return <AccessDenied text="এডমিন পাতা এডমিন বা ইউনিট লিডারের জন্য সংরক্ষিত।" onLogin={() => navigate('login')} onHome={() => navigate('home')} />;
    if (!['admin', 'leader'].includes(user.role)) return <AccessDenied text="এডমিন পাতা এডমিন বা ইউনিট লিডারের জন্য সংরক্ষিত।" onLogin={() => navigate('login')} onHome={() => navigate('home')} />;
    if (!adminData) return <div className="surface">লোড হচ্ছে...</div>;
    const publishNotice = async (event) => {
      event.preventDefault();
      const text = new FormData(event.currentTarget).get('notice');
      await api('/api/notices', { method: 'POST', body: JSON.stringify({ title: text, tag: 'নতুন', date: 'আজ' }) });
      setNotices(await api('/api/notices').then((data) => data.notices));
      event.currentTarget.reset();
      showToast('নোটিশ প্রকাশ হয়েছে');
    };
    return <section className="page-enter"><div className="surface admin-head"><div><h1>{user.role === 'admin' ? 'এডমিন ব্যবস্থাপনা প্যানেল' : 'ইউনিট লিডার প্যানেল'}</h1><p>{user.role === 'admin' ? 'সদস্য, নির্বাচন ও নোটিশ ব্যবস্থাপনা করুন।' : 'সদস্য তালিকা ও অবস্থা দেখুন।'}</p></div><span className="tag">{roleLabels[user.role]}</span></div>
      {user.role === 'admin' && <form className="surface notice-form" onSubmit={publishNotice}><h2>নতুন নোটিশ প্রকাশ করুন</h2><div className="form-grid notice-fields"><input name="notice" required placeholder="নোটিশের লেখা লিখুন..." /><button>প্রকাশ করুন</button></div></form>}
      <div className="surface table-wrap"><h2>সদস্য তালিকা ও এক্সেস নিয়ন্ত্রণ</h2><table><thead><tr><th>নাম</th><th>ইউনিট</th><th>মোবাইল</th><th>রোল</th><th>অবস্থা</th></tr></thead><tbody>{adminData.users.map((member) => <tr key={member._id}><td>{member.name}</td><td>{[member.district, member.upazila, member.union].filter(Boolean).join(', ')}</td><td>{member.mobile}</td><td>{roleLabels[member.role] || 'সদস্য'}</td><td>{member.status || 'অনুমোদিত'}</td></tr>)}</tbody></table></div>
    </section>;
  };

  const Contact = () => (
    <section className="page-enter contact-grid"><div className="surface"><h1>যোগাযোগ ও সহায়তা</h1><p>লগইন সমস্যা, রেজিস্ট্রেশন যাচাই বা যেকোনো প্রয়োজনে সরাসরি যোগাযোগ করুন।</p><div className="contact-phone"><div><strong>সরাসরি ফোন কল</strong><small>সকাল ৯টা – রাত ১০টা</small></div><a href="tel:+8801700000000">কল</a></div></div>
      <form className="surface" onSubmit={(event) => { event.preventDefault(); event.currentTarget.reset(); showToast('আপনার বার্তা গ্রহণ করা হয়েছে'); }}><h2>বার্তা পাঠান</h2><label>আপনার নাম<input required /></label><label>মোবাইল নম্বর<input type="tel" required placeholder="01XXXXXXXXX" /></label><label>বার্তা<textarea required rows="4" /></label><button>বার্তা পাঠান</button></form>
    </section>
  );

  const activePage = () => {
    if (page === 'mypage') return <DashboardPage />;
    if (page === 'election') return <ElectionPage />;
    if (page === 'admin') return <AdminPage />;
    if (page === 'contact') return <Contact />;
    if (page === 'login') return <Login />;
    return <Home />;
  };

  const navItems = [['home', 'হোম'], ['mypage', 'আমার পাতা'], ['election', 'নির্বাচন'], ['contact', 'যোগাযোগ'], ['admin', 'এডমিন']];
  return (
    <div className="app-shell">
      <header className="top-header"><div className="header-inner"><div className="brand-group"><div className="history-controls"><button onClick={back} disabled={historyIndex === 0} aria-label="পেছনে">‹</button><button onClick={forward} disabled={historyIndex === history.length - 1} aria-label="সামনে">›</button></div><button className="brand" onClick={() => navigate('home')}><img src="/zcf-logo.jpg" alt="ZCF" /><div><strong>জিয়া সাইবার ফোর্স - ZCF</strong><small>অফিসিয়াল ডিজিটাল নেটওয়ার্ক পোর্টাল</small></div></button></div>
        <nav className="desktop-nav">{navItems.map(([key, label]) => <button className={page === key ? 'active' : ''} key={key} onClick={() => navigate(key)}>{label}</button>)}</nav>
        <div className="header-actions"><button className="icon-button" onClick={() => setCallModal(true)} aria-label="ফোন">☎</button><button className="icon-button" onClick={() => setDark((value) => !value)} aria-label="থিম">{dark ? '☀' : '◐'}</button><button className="auth-button" onClick={() => navigate(user ? (user.role === 'admin' ? 'admin' : 'mypage') : 'login')}>{user ? (user.role === 'admin' ? 'এডমিন' : 'প্রোফাইল') : 'লগইন'}</button></div>
      </div><div className="gold-rule" /></header>
      <div className="ticker"><strong>ঘোষণা</strong><div><div>{[...notices, ...notices].map((notice, index) => <span key={`${notice._id}-${index}`}>• [{notice.tag}] {notice.title}</span>)}</div></div></div>
      {user && <div className="role-banner"><span><i /> স্বাগতম, <strong>{user.name}</strong> <em>{roleLabels[user.role] || 'সদস্য'}</em></span><button onClick={logout}>লগআউট</button></div>}
      <main>{activePage()}</main>
      <footer><div><div><strong>জিয়া সাইবার ফোর্স - ZCF</strong><p>নিরাপদ, সংগঠিত ও আধুনিক ডিজিটাল নেটওয়ার্ক পোর্টাল।</p></div><div><strong>দ্রুত লিংক</strong><p>{navItems.slice(0, 4).map(([key, label]) => <button key={key} onClick={() => navigate(key)}>{label}</button>)}</p></div><div><strong>জরুরি যোগাযোগ</strong><p>হেল্পলাইন নম্বর: ডেমো প্রিভিউ</p><small>© ২০২৬ জিয়া সাইবার ফোর্স (ZCF)</small></div></div></footer>
      <nav className="mobile-nav" aria-label="মোবাইল নেভিগেশন"><button onClick={back} disabled={historyIndex === 0}>‹<span>পেছনে</span></button><button onClick={() => navigate('home')}>⌂<span>হোম</span></button><button className="phone-nav" onClick={() => setCallModal(true)}>☎<span>ফোন</span></button><button onClick={() => navigate('mypage')}>♟<span>আমার পাতা</span></button><button onClick={forward} disabled={historyIndex === history.length - 1}>›<span>সামনে</span></button></nav>
      {toast && <div className="toast">{toast}</div>}
      {callModal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCallModal(false); }}><div className="call-modal"><button className="modal-close" onClick={() => setCallModal(false)}>×</button><h2>সরাসরি ফোন ও সহায়তা</h2><div className="contact-phone"><div><strong>কেন্দ্রীয় হেল্পলাইন</strong><small>সকাল ৯টা – রাত ১০টা</small></div><a href="tel:+8801700000000">কল করুন</a></div><button className="modal-contact" onClick={() => { setCallModal(false); navigate('contact'); }}>যোগাযোগ পাতা</button></div></div>}
    </div>
  );
}
