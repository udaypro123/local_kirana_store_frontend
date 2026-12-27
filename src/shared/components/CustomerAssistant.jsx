import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Check, ClipboardList, Mic, MessageCircleQuestion, Square, Store, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/shared/api/axios';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import './CustomerAssistant.css';

export default function CustomerAssistant() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null);
  const [shops, setShops] = useState([]);
  const [shopId, setShopId] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [fileName, setFileName] = useState('');
  const [orderMethod, setOrderMethod] = useState('upload');
  const [voiceText, setVoiceText] = useState('');
  const [voiceInterim, setVoiceInterim] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [shopsLoading, setShopsLoading] = useState(false);

  useEffect(() => {
    if (open && user?.role === 'customer') {
      setShopsLoading(true);
      Promise.all([
        api.get('/market/shops'),
        api.get('/market/shop/selected')
      ])
        .then(([shopsResponse, selectedResponse]) => {
          const availableShops = shopsResponse.data.data || [];
          const selectedId = selectedResponse.data.data?._id || '';
          setShops(availableShops);
          setShopId(
            availableShops.some((shop) => shop._id === selectedId)
              ? selectedId
              : ''
          );
        })
        .catch(() => setShops([]))
        .finally(() => setShopsLoading(false));
    }
  }, [open, user?.role]);

  if (user?.role !== 'customer') return null;

  const selectShop = (value) => {
    setShopId(value);
    setAnswer('');
    if (value) {
      api.post('/market/shop/select', { shopId: value }).catch(() => undefined);
    }
  };

  const openMode = (nextMode) => {
    setMode(nextMode);
    setOpen(true);
    setAnswer('');
    if (nextMode === 'order') setOrderMethod('upload');
  };

  const askQuestion = async (event) => {
    event.preventDefault();
    if (!shopId || !question.trim()) return;
    setLoading(true);
    setAnswer('');
    try {
      const response = await api.post('/requirements/ai-query', {
        shopId,
        question: question.trim()
      });
      setAnswer(response.data.data.answer);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Could not answer the question"));
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!shopId) {
      toast.error(language === 'hi' ? 'पहले दुकान चुनें' : translateText("Select a shop first"));
      return;
    }
    if (!fileRef.current?.files?.[0]) {
      toast.error(language === 'hi' ? 'पहले requirement सूची अपलोड करें' : translateText("Upload a requirement list"));
      return;
    }

    const form = new FormData();
    form.append('file', fileRef.current.files[0]);
    form.append('shopId', shopId);

    setLoading(true);
    try {
      const response = await api.post('/requirements/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(response.data.message);
      setOpen(false);
      setMode(null);
      setFileName('');
      navigate('/my-orders');
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Could not read the uploaded requirement"));
    } finally {
      setLoading(false);
    }
  };

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
  };

  const toggleVoiceRecognition = () => {
    if (listening) {
      stopVoiceRecognition();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error(language === 'hi'
        ? 'इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है'
        : translateText("Voice recognition is not supported in this browser"));
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const part = event.results[index][0].transcript;
        if (event.results[index].isFinal) finalText += part;
        else interimText += part;
      }
      setVoiceInterim(interimText.trim());
      setVoiceText((current) => {
        if (!finalText.trim()) return current;
        const separator = current && !/[।.!?]$/.test(current) ? ' ' : '';
        return `${current}${separator}${finalText.trim()}`.trim();
      });
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (!['no-speech', 'aborted'].includes(event.error)) {
        toast.error(language === 'hi'
          ? 'आवाज़ नहीं सुनी जा सकी, फिर कोशिश करें'
          : translateText("Could not hear the voice order"));
      }
    };
    recognition.onend = () => {
      setListening(false);
      setVoiceInterim('');
    };
    setListening(true);
    recognition.start();
  };

  const handleVoiceOrder = async (event) => {
    event.preventDefault();
    if (!shopId) {
      toast.error(language === 'hi' ? 'पहले दुकान चुनें' : translateText("Select a shop first"));
      return;
    }
    if (!voiceText.trim()) {
      toast.error(language === 'hi' ? 'पहले आवाज़ में ऑर्डर बोलें' : translateText("First record your voice order"));
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/requirements/voice', {
        shopId,
        text: voiceText.trim(),
        userNote: language === 'hi' ? 'आवाज़ के जरिए ऑर्डर' : 'Created from voice order'
      });
      toast.success(response.data.message);
      setOpen(false);
      setMode(null);
      setVoiceText('');
      setVoiceInterim('');
      navigate('/my-orders');
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Could not process the voice order"));
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setListening(false);
    setVoiceInterim('');
    setOpen(false);
    setMode(null);
    setAnswer('');
  };

  return (
    <>
      <button
        type="button"
        className="customer-assistant-launcher customer-assistant-launcher-qa"
        onClick={() => openMode('qa')}
        aria-label={language === 'hi' ? 'कुछ भी पूछें' : translateText("Ask Anything")}
        title={language === 'hi' ? 'कुछ भी पूछें' : translateText("Ask Anything")}
      >
        <MessageCircleQuestion className="h-5 w-5" />
        <span>{language === 'hi' ? 'पूछें' : translateText("Ask")}</span>
      </button>
      <button
        type="button"
        className="customer-assistant-launcher customer-assistant-launcher-order"
        onClick={() => openMode('order')}
        aria-label={language === 'hi' ? 'ऑर्डर' : translateText("Order")}
        title={language === 'hi' ? 'ऑर्डर' : translateText("Order")}
      >
        <ClipboardList className="h-5 w-5" />
        <span>{language === 'hi' ? 'ऑर्डर' : translateText("Order")}</span>
      </button>

      {open && (
        <div className="customer-assistant-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
          <section className="customer-assistant-panel" role="dialog" aria-modal="true" aria-label={translateText("KiranaGo AI assistant")}>
            <div className="customer-assistant-header">
              <div className="flex items-center gap-3">
                <span className="customer-assistant-avatar"><Bot className="h-5 w-5" /></span>
                <div>
                  <h2>{language === 'hi' ? 'किराना AI असिस्टेंट' : translateText("KiranaGo AI assistant")}</h2>
                  <p>{language === 'hi' ? 'दुकान के डेटा के अनुसार जवाब और ऑर्डर लिस्ट' : translateText("Answers and orders based on shop data")}</p>
                </div>
              </div>
              <button type="button" onClick={close} className="customer-assistant-close" aria-label={translateText("Close")}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="customer-assistant-body">
              <div className="customer-assistant-shop-picker">
                <div className="customer-assistant-shop-picker-heading">
                  <span>{t('assistant_select_shop')}</span>
                  <small>{shopsLoading ? t('loading') : `${shops.length} ${t('assistant_shop_count')}`}</small>
                </div>
                {shopsLoading ? (
                  <div className="customer-assistant-shop-loading">
                    <span className="customer-assistant-spinner" />
                    {translateText("Loading")}
                  </div>
                ) : shops.length ? (
                  <div className="customer-assistant-shop-list" role="radiogroup" aria-label={translateText("Select Shop")}>
                    {shops.map((shop) => {
                      const address = [shop.address?.city, shop.address?.state].filter(Boolean).join(', ');
                      const owner = shop.owner?.name || '';
                      const selected = shopId === shop._id;
                      return (
                        <button
                          type="button"
                          key={shop._id}
                          className={`customer-assistant-shop-item${selected ? ' selected' : ''}`}
                          role="radio"
                          aria-checked={selected}
                          onClick={() => selectShop(shop._id)}
                        >
                          <span className="customer-assistant-shop-logo">
                            <Store className="h-5 w-5" />
                          </span>
                          <span className="customer-assistant-shop-info">
                            <strong>{shop.name}</strong>
                            <small>{[owner, address].filter(Boolean).join(' • ')}</small>
                          </span>
                          <span className="customer-assistant-shop-radio" aria-hidden="true">
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="customer-assistant-empty-shops">
                    {t('assistant_no_shops')}
                  </p>
                )}
              </div>

              {mode === 'qa' && shopId && (
                <form onSubmit={askQuestion} className="customer-assistant-form">
                  <label className="customer-assistant-field">
                    <span>{language === 'hi' ? 'आपका सवाल' : translateText("Your question")}</span>
                    <textarea
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      placeholder={language === 'hi' ? 'दुकान में कौन-सा सामान उपलब्ध है?' : translateText("Ask about prices, stock, timing, or address")}
                      rows={3}
                    />
                  </label>
                  <button type="submit" className="btn-primary" disabled={loading || !shopId || !question.trim()}>
                    {loading ? t('loading') : (language === 'hi' ? 'जवाब पूछें' : translateText("Ask"))}
                  </button>
                  {answer && (
                    <div className="customer-assistant-answer">
                      <strong>{language === 'hi' ? 'जवाब' : translateText("Answer")}</strong>
                      <p>{answer}</p>
                    </div>
                  )}
                </form>
              )}

              {mode === 'order' && shopId && (
                <div className="customer-assistant-order">
                  <div className="customer-assistant-order-tabs" role="tablist" aria-label={t('order_method')}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={orderMethod === 'upload'}
                      className={orderMethod === 'upload' ? 'active' : ''}
                      onClick={() => setOrderMethod('upload')}
                    >
                      <Upload className="h-4 w-4" />
                      {t('upload_method')}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={orderMethod === 'voice'}
                      className={orderMethod === 'voice' ? 'active' : ''}
                      onClick={() => setOrderMethod('voice')}
                    >
                      <Mic className="h-4 w-4" />
                      {t('voice_method')}
                    </button>
                  </div>

                  {orderMethod === 'upload' ? (
                    <form onSubmit={handleUpload} className="customer-assistant-form">
                      <label className="customer-assistant-upload">
                        <Upload className="h-6 w-6" />
                        <span>
                          <strong>{t('upload_requirement_list')}</strong>
                          <small>{fileName || t('upload_formats')}</small>
                        </span>
                        <input
                          ref={fileRef}
                          type="file"
                          accept=".txt,.csv,.jpg,.jpeg,.png,.webp,text/plain,text/csv,image/jpeg,image/png,image/webp"
                          onChange={(event) => setFileName(event.target.files?.[0]?.name || '')}
                        />
                      </label>
                      <button type="submit" className="btn-primary" disabled={loading || !shopId}>
                        {loading ? t('loading') : t('upload_and_send')}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVoiceOrder} className="customer-assistant-form">
                      <div className={`customer-assistant-voice${listening ? ' listening' : ''}`}>
                        <button
                          type="button"
                          className="customer-assistant-mic"
                          onClick={toggleVoiceRecognition}
                          aria-label={listening ? t('stop_recording') : t('start_recording')}
                        >
                          {listening ? <Square className="h-6 w-6" /> : <Mic className="h-7 w-7" />}
                        </button>
                        <strong>{listening ? t('listening') : t('tap_to_speak')}</strong>
                        <small>{listening ? t('speak_items') : t('voice_hint')}</small>
                        {listening && <span className="customer-assistant-voice-waves" aria-hidden="true"><i /><i /><i /><i /></span>}
                      </div>
                      <label className="customer-assistant-field">
                        <span>{t('recognized_order')}</span>
                        <textarea
                          value={`${voiceText}${voiceText && voiceInterim ? ' ' : ''}${voiceInterim}`}
                          onChange={(event) => {
                            setVoiceInterim('');
                            setVoiceText(event.target.value);
                          }}
                          placeholder={t('voice_placeholder')}
                          rows={3}
                        />
                      </label>
                      <button type="submit" className="btn-primary" disabled={loading || !shopId || !voiceText.trim()}>
                        {loading ? t('loading') : t('send_voice_order')}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
