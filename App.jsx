import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Calendar, CheckSquare, Video, UserPlus, Shield, Phone, MapPin,
  Clock, Plus, Trash2, Check, X, AlertCircle, Play, Share2, Download,
  Smartphone, Cloud, Search, Award, ClipboardList, HeartPulse, Sparkles
} from 'lucide-react';
import {
  collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';

// Escudo Oficial Matos Futsal
const MatosCrest = ({ className = "w-11 h-11" }) => (
  <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M60 8L106 26V60C106 88 86 108 60 115C34 108 14 88 14 60V26L60 8Z" fill="#059669" stroke="#F59E0B" strokeWidth="4"/>
    <path d="M60 15L99 30V60C99 84 82 101 60 107C38 101 21 84 21 60V30L60 15Z" fill="#064E3B"/>
    <circle cx="60" cy="49" r="14" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.5"/>
    <polygon points="60,41 67,46 64,54 56,54 53,46" fill="#090D16"/>
    <text x="60" y="79" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" letterSpacing="0.8">MATOS</text>
    <text x="60" y="91" textAnchor="middle" fill="#FBBF24" fontSize="8" fontWeight="800" letterSpacing="1.8">FUTSAL</text>
  </svg>
);

const DEFAULT_COACHES = [
  { id: 'c1', name: 'Prof. Roberto Matos', role: 'Coordenador & Treinador Principal', phone: '(43) 99999-0001', category: 'Ambas (A e B)' }
];

const DEFAULT_VIDEOS = [
  {
    id: 'v1',
    title: 'Saída de Pressão 3-1 no Futsal',
    category: 'Ambas',
    description: 'Movimentação de pivô e alas para quebrar marcação alta na quadra.',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  },
  {
    id: 'v2',
    title: 'Jogada Ensaiada de Escanteio em X',
    category: 'Categoria A (15-17)',
    description: 'Troca rápida entre ala e fixo para finalização na segunda trave.',
    url: 'https://www.youtube.com/watch?v=ysz5S6PUM-U'
  }
];

function calcAge(birthDate) {
  if (!birthDate) return null;
  const today = new Date();
  const dob = new Date(birthDate + 'T00:00:00');
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

function suggestCategory(birthDate) {
  const age = calcAge(birthDate);
  if (age === null) return 'Categoria B (11-14)';
  return age >= 15 ? 'Categoria A (15-17)' : 'Categoria B (11-14)';
}

function getYouTubeEmbed(url) {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regExp);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('atletas');
  const [publicSignupMode, setPublicSignupMode] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [searchTerm, setSearchTerm] = useState('');

  // Estados principais
  const [athletes, setAthletes] = useState([]);
  const [coaches, setCoaches] = useState(DEFAULT_COACHES);
  const [trainings, setTrainings] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [videos, setVideos] = useState(DEFAULT_VIDEOS);

  // PWA Install prompt
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosGuide, setShowIosGuide] = useState(false);

  // Formulário de Atleta
  const [athleteForm, setAthleteForm] = useState({
    name: '', birthDate: '', category: 'Categoria B (11-14)', position: 'Ala',
    dominantFoot: 'Destro', phone: '', guardianName: '', guardianPhone: '',
    address: '', school: '', medicalNotes: '', photo: ''
  });
  const [signupSuccess, setSignupSuccess] = useState(false);

  // Formulário de Professor Voluntário
  const [coachForm, setCoachForm] = useState({ name: '', role: 'Professor Voluntário', phone: '', category: 'Ambas (A e B)' });

  // Formulário de Treino
  const [trainingForm, setTrainingForm] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '18:30',
    category: 'Categoria B (11-14)',
    location: 'Ginásio Municipal de Rosário do Ivaí',
    coach: 'Prof. Roberto Matos',
    focus: 'Fundamentos, passe e finalização'
  });

  // Chamada
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceCategory, setAttendanceCategory] = useState('Categoria B (11-14)');

  // Formulário de Vídeo
  const [videoForm, setVideoForm] = useState({ title: '', category: 'Ambas', description: '', url: '' });

  // Captura evento de instalação PWA
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Sincronização em tempo real (Firebase Firestore ou LocalStorage)
  useEffect(() => {
    if (isFirebaseConfigured && db) {
      const unsubAthletes = onSnapshot(collection(db, 'athletes'), (snap) => {
        setAthletes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      const unsubCoaches = onSnapshot(collection(db, 'coaches'), (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setCoaches(list.length ? list : DEFAULT_COACHES);
      });
      const unsubTrainings = onSnapshot(collection(db, 'trainings'), (snap) => {
        setTrainings(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      const unsubAttendance = onSnapshot(collection(db, 'attendance'), (snap) => {
        setAttendance(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      const unsubVideos = onSnapshot(collection(db, 'videos'), (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setVideos(list.length ? list : DEFAULT_VIDEOS);
      });
      return () => {
        unsubAthletes(); unsubCoaches(); unsubTrainings(); unsubAttendance(); unsubVideos();
      };
    } else {
      setAthletes(JSON.parse(localStorage.getItem('mf_athletes') || '[]'));
      const savedCoaches = JSON.parse(localStorage.getItem('mf_coaches') || 'null');
      if (savedCoaches) setCoaches(savedCoaches);
      setTrainings(JSON.parse(localStorage.getItem('mf_trainings') || '[]'));
      setAttendance(JSON.parse(localStorage.getItem('mf_attendance') || '[]'));
      const savedVideos = JSON.parse(localStorage.getItem('mf_videos') || 'null');
      if (savedVideos) setVideos(savedVideos);
    }
  }, []);

  // Compressão de foto para não pesar no Firestore
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 240;
        const scale = maxW / img.width;
        canvas.width = maxW;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setAthleteForm(prev => ({ ...prev, photo: canvas.toDataURL('image/jpeg', 0.72) }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Salvar Atleta
  const handleAddAthlete = async (e) => {
    e.preventDefault();
    if (!athleteForm.name.trim()) return;
    const payload = { ...athleteForm, createdAt: new Date().toISOString() };
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'athletes'), payload);
    } else {
      const next = [{ id: Date.now().toString(), ...payload }, ...athletes];
      setAthletes(next);
      localStorage.setItem('mf_athletes', JSON.stringify(next));
    }
    setAthleteForm({
      name: '', birthDate: '', category: 'Categoria B (11-14)', position: 'Ala',
      dominantFoot: 'Destro', phone: '', guardianName: '', guardianPhone: '',
      address: '', school: '', medicalNotes: '', photo: ''
    });
    if (publicSignupMode) {
      setSignupSuccess(true);
      setTimeout(() => setSignupSuccess(false), 5000);
    }
  };

  const handleDeleteAthlete = async (id) => {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'athletes', id));
    } else {
      const next = athletes.filter(a => a.id !== id);
      setAthletes(next);
      localStorage.setItem('mf_athletes', JSON.stringify(next));
    }
  };

  // Salvar Professor Voluntário
  const handleAddCoach = async (e) => {
    e.preventDefault();
    if (!coachForm.name.trim()) return;
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'coaches'), coachForm);
    } else {
      const next = [...coaches, { id: Date.now().toString(), ...coachForm }];
      setCoaches(next);
      localStorage.setItem('mf_coaches', JSON.stringify(next));
    }
    setCoachForm({ name: '', role: 'Professor Voluntário', phone: '', category: 'Ambas (A e B)' });
  };

  // Salvar Treino
  const handleAddTraining = async (e) => {
    e.preventDefault();
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'trainings'), trainingForm);
    } else {
      const next = [{ id: Date.now().toString(), ...trainingForm }, ...trainings];
      setTrainings(next);
      localStorage.setItem('mf_trainings', JSON.stringify(next));
    }
  };

  const copyTrainingReminder = (t) => {
    const [y, m, d] = t.date.split('-');
    const text = `⚽ *TREINO MATOS FUTSAL* ⚽\n\n📅 *Data:* ${d}/${m}/${y}\n⏰ *Horário:* ${t.time}\n🏆 *Categoria:* ${t.category}\n📍 *Local:* ${t.location}\n👨‍🏫 *Professor:* ${t.coach}\n🎯 *Foco:* ${t.focus}\n\n_Chegar com 15 min de antecedência. Levar garrafinha de água!_`;
    navigator.clipboard.writeText(text);
    alert('Lembrete copiado! Agora é só colar no grupo do WhatsApp.');
  };

  // Marcar Presença
  const markAttendance = async (athleteId, status) => {
    const existing = attendance.find(a => a.athleteId === athleteId && a.date === attendanceDate);
    if (isFirebaseConfigured && db) {
      if (existing) {
        await updateDoc(doc(db, 'attendance', existing.id), { status });
      } else {
        await addDoc(collection(db, 'attendance'), { athleteId, date: attendanceDate, category: attendanceCategory, status });
      }
    } else {
      let next;
      if (existing) {
        next = attendance.map(a => a.id === existing.id ? { ...a, status } : a);
      } else {
        next = [...attendance, { id: Date.now().toString(), athleteId, date: attendanceDate, category: attendanceCategory, status }];
      }
      setAttendance(next);
      localStorage.setItem('mf_attendance', JSON.stringify(next));
    }
  };

  // Adicionar Vídeo
  const handleAddVideo = async (e) => {
    e.preventDefault();
    if (!videoForm.title.trim() || !videoForm.url.trim()) return;
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'videos'), videoForm);
    } else {
      const next = [{ id: Date.now().toString(), ...videoForm }, ...videos];
      setVideos(next);
      localStorage.setItem('mf_videos', JSON.stringify(next));
    }
    setVideoForm({ title: '', category: 'Ambas', description: '', url: '' });
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setShowIosGuide(true);
    }
  };

  const filteredAthletes = useMemo(() => {
    return athletes.filter(a => {
      const matchCat = selectedCategory === 'Todas' || a.category === selectedCategory;
      const matchSearch = a.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [athletes, selectedCategory, searchTerm]);

  // Tela Pública de Auto-Cadastro do Atleta
  if (publicSignupMode) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <MatosCrest className="w-12 h-12" />
              <div>
                <h1 className="text-xl font-black text-white">MATOS FUTSAL</h1>
                <p className="text-xs text-emerald-400">Ficha Oficial de Inscrição do Atleta</p>
              </div>
            </div>
            <button
              onClick={() => setPublicSignupMode(false)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Área dos Professores
            </button>
          </div>

          {signupSuccess && (
            <div className="mb-6 p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500 text-emerald-200 flex items-center gap-3">
              <Check className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold">Inscrição enviada com sucesso!</p>
                <p className="text-xs">Seus dados já aparecem para a comissão técnica da Matos Futsal.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleAddAthlete} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-amber-400">Preencha seus dados</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nome Completo do Atleta *</label>
                <input required value={athleteForm.name} onChange={e => setAthleteForm({ ...athleteForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" placeholder="Ex: Lucas Silva" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Data de Nascimento *</label>
                <input required type="date" value={athleteForm.birthDate}
                  onChange={e => {
                    const bd = e.target.value;
                    setAthleteForm({ ...athleteForm, birthDate: bd, category: suggestCategory(bd) });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Categoria (Automática pela idade)</label>
                <select value={athleteForm.category} onChange={e => setAthleteForm({ ...athleteForm, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm">
                  <option>Categoria B (11-14)</option>
                  <option>Categoria A (15-17)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Posição Preferida</label>
                <select value={athleteForm.position} onChange={e => setAthleteForm({ ...athleteForm, position: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm">
                  <option>Goleiro</option>
                  <option>Fixo</option>
                  <option>Ala</option>
                  <option>Pivô</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">WhatsApp do Atleta</label>
                <input value={athleteForm.phone} onChange={e => setAthleteForm({ ...athleteForm, phone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" placeholder="(43) 99999-9999" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nome do Responsável *</label>
                <input required value={athleteForm.guardianName} onChange={e => setAthleteForm({ ...athleteForm, guardianName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Telefone do Responsável *</label>
                <input required value={athleteForm.guardianPhone} onChange={e => setAthleteForm({ ...athleteForm, guardianPhone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Foto do Atleta</label>
                <input type="file" accept="image/*" onChange={handlePhotoUpload}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs" />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Endereço Completo</label>
              <input value={athleteForm.address} onChange={e => setAthleteForm({ ...athleteForm, address: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" placeholder="Rua, número e bairro" />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Observações Médicas / Alergias</label>
              <input value={athleteForm.medicalNotes} onChange={e => setAthleteForm({ ...athleteForm, medicalNotes: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm" placeholder="Ex: Nenhuma, asma leve, etc." />
            </div>

            <button type="submit" className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-white transition">
              Concluir Inscrição na Matos Futsal
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MatosCrest className="w-11 h-11" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-white">MATOS FUTSAL</h1>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isFirebaseConfigured ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}>
                  {isFirebaseConfigured ? 'NUVEM ATIVA' : 'MODO LOCAL'}
                </span>
              </div>
              <p className="text-xs text-slate-400">Categorias B (11-14) & A (15-17) • Rosário do Ivaí</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPublicSignupMode(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
            >
              <UserPlus className="w-4 h-4" />
              Auto-Cadastro Atleta
            </button>
            <button
              onClick={handleInstallClick}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
            >
              <Download className="w-4 h-4" />
              Instalar App
            </button>
          </div>
        </div>

        {/* Navegação */}
        <nav className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto pb-2">
          {[
            { id: 'atletas', label: 'Atletas', icon: Users },
            { id: 'treinos', label: 'Agenda & Lembretes', icon: Calendar },
            { id: 'chamada', label: 'Lista de Chamada', icon: CheckSquare },
            { id: 'videos', label: 'Vídeos de Jogadas', icon: Video },
            { id: 'professores', label: 'Voluntários', icon: Shield }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  active ? 'bg-emerald-600 text-white' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Modal Guia iPhone */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-400" /> Instalar no Celular
              </h3>
              <button onClick={() => setShowIosGuide(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-300">
              Para instalar o <strong>Matos Futsal</strong> na tela inicial do seu aparelho como aplicativo:
            </p>
            <ul className="text-xs text-slate-300 space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <li><strong>Android (Chrome):</strong> Toque nos 3 pontinhos (⋮) no canto superior direito e escolha <em>"Instalar aplicativo"</em> ou <em>"Adicionar à tela inicial"</em>.</li>
              <li><strong>iPhone (Safari):</strong> Toque no ícone de <em>Compartilhar</em> na barra inferior e escolha <em>"Adicionar à Tela de Início"</em>.</li>
            </ul>
            <button onClick={() => setShowIosGuide(false)} className="w-full py-2.5 rounded-xl bg-emerald-600 font-bold text-sm">
              Entendi
            </button>
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* ABA ATLETAS */}
        {activeTab === 'atletas' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddAthlete} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
              <h2 className="font-bold text-emerald-400 flex items-center gap-2">
                <UserPlus className="w-5 h-5" /> Cadastrar Novo Atleta
              </h2>
              <input required placeholder="Nome completo *" value={athleteForm.name}
                onChange={e => setAthleteForm({ ...athleteForm, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="date" value={athleteForm.birthDate}
                  onChange={e => setAthleteForm({ ...athleteForm, birthDate: e.target.value, category: suggestCategory(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
                <select value={athleteForm.category} onChange={e => setAthleteForm({ ...athleteForm, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                  <option>Categoria B (11-14)</option>
                  <option>Categoria A (15-17)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={athleteForm.position} onChange={e => setAthleteForm({ ...athleteForm, position: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                  <option>Goleiro</option><option>Fixo</option><option>Ala</option><option>Pivô</option>
                </select>
                <input placeholder="Tel/WhatsApp Atleta" value={athleteForm.phone}
                  onChange={e => setAthleteForm({ ...athleteForm, phone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              </div>
              <input placeholder="Nome do Responsável" value={athleteForm.guardianName}
                onChange={e => setAthleteForm({ ...athleteForm, guardianName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <input placeholder="Telefone do Responsável" value={athleteForm.guardianPhone}
                onChange={e => setAthleteForm({ ...athleteForm, guardianPhone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <input placeholder="Endereço completo" value={athleteForm.address}
                onChange={e => setAthleteForm({ ...athleteForm, address: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <input placeholder="Observações médicas / alergias" value={athleteForm.medicalNotes}
                onChange={e => setAthleteForm({ ...athleteForm, medicalNotes: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Foto do Atleta</label>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="w-full text-xs text-slate-400" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm">
                Salvar Ficha do Atleta
              </button>
            </form>

            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap gap-2 items-center justify-between bg-slate-900 p-3 rounded-2xl border border-slate-800">
                <div className="flex gap-1.5">
                  {['Todas', 'Categoria B (11-14)', 'Categoria A (15-17)'].map(cat => (
                    <button key={cat} onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ${selectedCategory === cat ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input placeholder="Buscar atleta..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs" />
                </div>
              </div>

              {filteredAthletes.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
                  Nenhum atleta cadastrado nesta visualização. Use o formulário ao lado ou o modo Auto-Cadastro.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredAthletes.map(a => (
                    <div key={a.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-3 items-start">
                      {a.photo ? (
                        <img src={a.photo} alt={a.name} className="w-14 h-14 rounded-xl object-cover border border-emerald-500/40 shrink-0" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-emerald-950 border border-emerald-500/30 flex items-center justify-center font-black text-emerald-400 text-lg shrink-0">
                          {a.name.charAt(0)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-white truncate">{a.name}</h3>
                          <button onClick={() => handleDeleteAthlete(a.id)} className="text-slate-500 hover:text-red-400">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-emerald-400 font-semibold">{a.category} • {a.position}</p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {a.birthDate ? `${calcAge(a.birthDate)} anos` : ''} {a.phone ? `• ${a.phone}` : ''}
                        </p>
                        {a.guardianName && (
                          <p className="text-[11px] text-slate-400">Resp.: {a.guardianName} ({a.guardianPhone})</p>
                        )}
                        {a.address && <p className="text-[11px] text-slate-500 truncate">{a.address}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA TREINOS */}
        {activeTab === 'treinos' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddTraining} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
              <h2 className="font-bold text-emerald-400 flex items-center gap-2">
                <Calendar className="w-5 h-5" /> Agendar Treino
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <input required type="date" value={trainingForm.date} onChange={e => setTrainingForm({ ...trainingForm, date: e.target.value })}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
                <input required type="time" value={trainingForm.time} onChange={e => setTrainingForm({ ...trainingForm, time: e.target.value })}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              </div>
              <select value={trainingForm.category} onChange={e => setTrainingForm({ ...trainingForm, category: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                <option>Categoria B (11-14)</option>
                <option>Categoria A (15-17)</option>
                <option>Ambas as Categorias</option>
              </select>
              <input placeholder="Local do treino" value={trainingForm.location} onChange={e => setTrainingForm({ ...trainingForm, location: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <select value={trainingForm.coach} onChange={e => setTrainingForm({ ...trainingForm, coach: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                {coaches.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <input placeholder="Objetivo / Foco do treino" value={trainingForm.focus} onChange={e => setTrainingForm({ ...trainingForm, focus: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm">
                Salvar Horário de Treino
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {trainings.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
                  Nenhum treino agendado ainda.
                </div>
              ) : trainings.map(t => (
                <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300">{t.category}</span>
                    <h3 className="font-bold text-white mt-2">{t.date.split('-').reverse().join('/')} às {t.time}</h3>
                    <p className="text-xs text-slate-400">{t.location} • {t.coach}</p>
                    <p className="text-xs text-amber-400 mt-1">Foco: {t.focus}</p>
                  </div>
                  <button onClick={() => copyTrainingReminder(t)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold">
                    <Share2 className="w-4 h-4" /> Copiar Lembrete WhatsApp
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA CHAMADA */}
        {activeTab === 'chamada' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-emerald-400 flex items-center gap-2">
                <CheckSquare className="w-5 h-5" /> Controle de Presença
              </h2>
              <div className="flex flex-wrap gap-2">
                <input type="date" value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs" />
                <select value={attendanceCategory} onChange={e => setAttendanceCategory(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
                  <option>Categoria B (11-14)</option>
                  <option>Categoria A (15-17)</option>
                </select>
              </div>
            </div>

            <div className="divide-y divide-slate-800">
              {athletes.filter(a => a.category === attendanceCategory).map(a => {
                const rec = attendance.find(r => r.athleteId === a.id && r.date === attendanceDate);
                return (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-white">{a.name}</p>
                      <p className="text-xs text-slate-400">{a.position}</p>
                    </div>
                    <div className="flex gap-1.5">
                      {[
                        { code: 'P', label: 'Presente', color: 'bg-emerald-600' },
                        { code: 'F', label: 'Falta', color: 'bg-red-600' },
                        { code: 'J', label: 'Justificada', color: 'bg-amber-600' }
                      ].map(btn => (
                        <button key={btn.code} onClick={() => markAttendance(a.id, btn.code)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                            rec?.status === btn.code ? `${btn.color} text-white` : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                          }`}>
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA VÍDEOS */}
        {activeTab === 'videos' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddVideo} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
              <h2 className="font-bold text-emerald-400 flex items-center gap-2">
                <Video className="w-5 h-5" /> Adicionar Vídeo de Jogada
              </h2>
              <input required placeholder="Título da jogada / treino" value={videoForm.title}
                onChange={e => setVideoForm({ ...videoForm, title: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <select value={videoForm.category} onChange={e => setVideoForm({ ...videoForm, category: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                <option>Ambas</option>
                <option>Categoria B (11-14)</option>
                <option>Categoria A (15-17)</option>
              </select>
              <input required placeholder="Link do YouTube" value={videoForm.url}
                onChange={e => setVideoForm({ ...videoForm, url: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <textarea placeholder="Explicação tática para os atletas" value={videoForm.description}
                onChange={e => setVideoForm({ ...videoForm, description: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" rows={3} />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm">
                Publicar Vídeo
              </button>
            </form>

            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              {videos.map(v => {
                const embed = getYouTubeEmbed(v.url);
                return (
                  <div key={v.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                    {embed ? (
                      <iframe src={embed} title={v.title} className="w-full aspect-video" allowFullScreen />
                    ) : (
                      <a href={v.url} target="_blank" rel="noreferrer" className="block p-6 bg-slate-950 text-emerald-400 text-sm underline">
                        Abrir vídeo externo
                      </a>
                    )}
                    <div className="p-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">{v.category}</span>
                      <h3 className="font-bold text-white mt-1.5">{v.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{v.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA PROFESSORES VOLUNTÁRIOS */}
        {activeTab === 'professores' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddCoach} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
              <h2 className="font-bold text-emerald-400 flex items-center gap-2">
                <Shield className="w-5 h-5" /> Cadastrar Professor Voluntário
              </h2>
              <input required placeholder="Nome completo" value={coachForm.name}
                onChange={e => setCoachForm({ ...coachForm, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <input placeholder="Função (ex: Auxiliar Técnico, Preparador)" value={coachForm.role}
                onChange={e => setCoachForm({ ...coachForm, role: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <input placeholder="Telefone / WhatsApp" value={coachForm.phone}
                onChange={e => setCoachForm({ ...coachForm, phone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm" />
              <select value={coachForm.category} onChange={e => setCoachForm({ ...coachForm, category: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm">
                <option>Ambas (A e B)</option>
                <option>Categoria B (11-14)</option>
                <option>Categoria A (15-17)</option>
              </select>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm">
                Cadastrar Voluntário
              </button>
            </form>

            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
              {coaches.map(c => (
                <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <h3 className="font-bold text-white">{c.name}</h3>
                  <p className="text-xs text-emerald-400">{c.role}</p>
                  <p className="text-xs text-slate-400 mt-1">Atuação: {c.category}</p>
                  {c.phone && <p className="text-xs text-slate-400">WhatsApp: {c.phone}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
