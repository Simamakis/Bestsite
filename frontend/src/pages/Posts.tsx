import React, { useState, useEffect, lazy, Suspense } from 'react';
import ReactDOM from 'react-dom';
import { useLayoutState } from '../contexts/LayoutContext';
import { MirrorGradientContainer, usePanelRegistration } from '../components/MirrorGradientProvider';
import PageLayout from '../components/PageLayout';
import { listPosts, createPost, PostDTO, toggleReaction } from '../services/postsService';
import { FaPlus, FaCog, FaEdit, FaFileAlt } from 'react-icons/fa';
import AdsIcon from '../../Только промты!!!!/icons8-реклама-64.png';
import '../styles/GlobalStyles.css';
import '../styles/PageLayout.css';
import CreatePostModal from '../components/Posts/CreatePostModal';
import PostCard from '../components/Posts/PostCard';
import { loadMapsGL } from '../services/mapsGLLoader';

// Ленивая загрузка тяжелых компонентов
const LazyPostConstructor = lazy(() => import('../components/Posts/PostConstructor'));
const LazyInteractivePostView = lazy(() => import('../components/Posts/InteractivePostView'));
const LazyPostDetail = lazy(() => import('./Posts/PostDetail'));

type ContentFilter = 'all' | 'post' | 'guide';

const PostsPage: React.FC = () => {
  console.log('🚀 PostsPage: Компонент смонтирован!');
  const layout = useLayoutState();
  const { registerPanel, unregisterPanel } = usePanelRegistration();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPostConstructor, setShowPostConstructor] = useState(false);
  const [selectedPost, setSelectedPost] = useState<PostDTO | null>(null);
  const [showInteractivePost, setShowInteractivePost] = useState(false);
  const [expandedPosts, setExpandedPosts] = useState<Record<string, boolean>>({});
  const [showAdsPanel, setShowAdsPanel] = useState(false);
  const [contentFilter, setContentFilter] = useState<ContentFilter>('all');

  useEffect(() => {
    registerPanel();
    return () => {
      unregisterPanel();
    };
  }, [registerPanel, unregisterPanel]);

  // Предзагружаем MapsGL при загрузке страницы постов для быстрой работы карт в постах
  useEffect(() => {
    loadMapsGL().catch(err => {
      console.warn('Не удалось предзагрузить MapsGL:', err);
    });
  }, []);

  // Глобальный обработчик ошибок message channel
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      // Игнорируем ошибки message channel (обычно от расширений браузера)
      if (event.reason && event.reason.message && 
          event.reason.message.includes('message channel closed')) {
        event.preventDefault();
        return;
      }
    };

    const handleError = (event: ErrorEvent) => {
      // Игнорируем ошибки message channel
      if (event.message && event.message.includes('message channel closed')) {
        event.preventDefault();
        return;
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  // Загружаем посты и путеводители
  // Загружаем СРАЗУ при монтировании компонента, независимо от состояния панелей
  useEffect(() => {
    console.log('⚡ Posts: useEffect запущен! contentFilter:', contentFilter);
    let cancelled = false;
    
    const loadPosts = async () => {
      try {
        console.log('📥 Posts: Начинаем загрузку данных...');
        setLoading(true);
        const response = await listPosts({ 
          limit: 50,
          content_type: contentFilter === 'all' ? 'all' : contentFilter
        });
        console.log('📦 Posts: Ответ от API получен:', response);
        if (!cancelled) {
          console.log('✅ Posts: Данные загружены:', response.data?.length || 0, 'постов');
          setPosts(response.data || []);
          setLoading(false);
        } else {
          console.log('⚠️ Posts: Компонент размонтирован, данные не устанавливаем');
        }
      } catch (error) {
        console.error('❌ Posts: Ошибка загрузки контента:', error);
        if (!cancelled) {
          setPosts([]);
          setLoading(false);
        }
      }
    };

    // Загружаем данные сразу, не ждём активации панели
    console.log('🚀 Posts: Вызываем loadPosts()...');
    loadPosts();

    return () => {
      console.log('🧹 Posts: Очистка useEffect');
      cancelled = true;
    };
  }, [contentFilter]);

  const handlePostCreated = (newPost: PostDTO) => {
    // Добавляем пост в начало списка
    setPosts(prev => {
      // Убираем дубликаты (на случай если пост уже есть)
      const filtered = prev.filter(p => p.id !== newPost.id);
      return [newPost, ...filtered];
    });
    
    // Перезагружаем список постов для получения актуальных данных
    const loadPosts = async () => {
      try {
        const response = await listPosts({ limit: 50 });
        // Убираем дубликаты
        const uniquePosts = Array.from(
          new Map([newPost, ...response.data].map(post => [post.id, post])).values()
        );
        setPosts(uniquePosts);
      } catch (error) {
        // Тихая ошибка - не показываем пользователю
      }
    };
    
    // Небольшая задержка перед перезагрузкой, чтобы дать серверу время сохранить
    setTimeout(loadPosts, 1000);
  };

  // Проверяем, есть ли интерактивный контент в посте
  const hasInteractiveContent = (post: PostDTO) => {
    return !!(post.route_id || post.marker_id || post.event_id);
  };

  const handlePostClick = (post: PostDTO) => {
    // Всегда инлайн-раскрытие, как VK
    setExpandedPosts(prev => ({ ...prev, [post.id]: !prev[post.id] }));
  };

  const handleBackToList = () => {
    setSelectedPost(null);
    setShowInteractivePost(false);
  };

  const handleCloseInteractivePost = () => {
    setShowInteractivePost(false);
    setSelectedPost(null);
  };

  const handlePostConstructorSave = async (postData: any) => {
    try {
      // Формируем тело поста
      let body = postData.description || postData.body || '';
      
      // Извлекаем фото URL
      let photoUrls: string | undefined;
      if (postData.photoUrls) {
        photoUrls = postData.photoUrls;
      } else if (postData.images?.items) {
        // Альтернативный путь - извлекаем из images.items
        const urls = postData.images.items
          .filter((img: any) => img.src && !img.src.startsWith('blob:') && !img.src.startsWith('data:') && !img.src.startsWith('http://localhost:5173'))
          .map((img: any) => img.src);
        photoUrls = urls.length > 0 ? urls.join(',') : undefined;
      }
      
      // Извлекаем данные карты (крючки)
      let marker_id: string | undefined;
      let route_id: string | undefined;
      let event_id: string | undefined;
      
      if (postData.map?.elements) {
        // Берем первый маркер, если есть
        if (postData.map.elements.markers && Array.isArray(postData.map.elements.markers) && postData.map.elements.markers.length > 0) {
          const firstMarker = postData.map.elements.markers[0];
          marker_id = firstMarker.id || firstMarker.marker_id || firstMarker.markerId;
          if (!marker_id || typeof marker_id !== 'string' || marker_id.length === 0) {
            marker_id = undefined;
          }
        }
        
        // Берем первый маршрут, если есть
        if (postData.map.elements.routes && Array.isArray(postData.map.elements.routes) && postData.map.elements.routes.length > 0) {
          const firstRoute = postData.map.elements.routes[0];
          route_id = firstRoute.id || firstRoute.route_id || firstRoute.routeId;
          if (!route_id || typeof route_id !== 'string' || route_id.length === 0) {
            route_id = undefined;
          }
        }
        
        // Берем первое событие, если есть
        if (postData.map.elements.events && Array.isArray(postData.map.elements.events) && postData.map.elements.events.length > 0) {
          const firstEvent = postData.map.elements.events[0];
          event_id = firstEvent.id || firstEvent.event_id || firstEvent.eventId;
          if (!event_id || typeof event_id !== 'string' || event_id.length === 0) {
            event_id = undefined;
          }
        }
      }
      
      // Валидация: убеждаемся, что есть хотя бы заголовок или описание
      if (!postData.title && !body.trim()) {
        alert('❌ Добавьте заголовок или описание поста');
        return;
      }
      
      // Показываем информацию о том, что сохраняем
      const infoMessage = [
        `📝 Заголовок: ${postData.title || 'нет'}`,
        `📄 Описание: ${body.trim() ? 'есть' : 'нет'}`,
        `📸 Фото: ${photoUrls ? photoUrls.split(',').length + ' шт.' : 'нет'}`,
        `📍 Маркер: ${marker_id ? 'есть' : 'нет'}`,
        `🗺️ Маршрут: ${route_id ? 'есть' : 'нет'}`,
        `📅 Событие: ${event_id ? 'есть' : 'нет'}`
      ].join('\n');
      
      // Создаем пост через API
      const createPostData = {
        title: postData.title?.trim() || undefined,
        body: body.trim() || undefined,
        photo_urls: photoUrls,
        marker_id: marker_id,
        route_id: route_id,
        event_id: event_id,
        template: 'mobile'
      };
      
      const created = await createPost(createPostData);
      
      // Показываем успех
      alert(`✅ Пост успешно создан!\n\n${infoMessage}`);
      
      // Добавляем пост в список
      handlePostCreated(created);
      
      // Закрываем конструктор
      setShowPostConstructor(false);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`❌ Не удалось сохранить пост:\n${errorMessage}`);
    }
  };


  // Если открыт конструктор постов, показываем его
  if (showPostConstructor) {
    return (
      <MirrorGradientContainer className="page-layout-container page-container posts-mode">
        <div className="page-main-area">
          <div className="page-content-wrapper">
            <div className="page-main-panel relative">
              <Suspense fallback={<div className="text-center p-8">Загрузка конструктора...</div>}>
                <LazyPostConstructor
                  onSave={handlePostConstructorSave}
                  onClose={() => setShowPostConstructor(false)}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </MirrorGradientContainer>
    );
  }

  // Если открыт пост с интерактивным контентом, показываем полноэкранный режим
  if (showInteractivePost && selectedPost) {
    return (
      <Suspense fallback={<div className="text-center p-8">Загрузка интерактивного просмотра...</div>}>
        <LazyInteractivePostView
        post={selectedPost}
        onClose={handleCloseInteractivePost}
        onReaction={async (postId: string, emoji: string) => {
          try {
            await toggleReaction(postId, emoji);
            // Обновляем локально после успешного ответа
          } catch (error) {
            console.error('Ошибка при добавлении реакции:', error);
          }
        }}
        onLike={(postId) => {
          console.log('Лайк поста:', postId);
          // TODO: Реализовать лайк
        }}
        onComment={(postId) => {
          console.log('Комментарий к посту:', postId);
          // TODO: Реализовать комментарии
        }}
        onShare={(postId) => {
          console.log('Поделиться постом:', postId);
          // TODO: Реализовать поделиться
        }}
        />
      </Suspense>
    );
  }

  // Если открыт пост без интерактивного контента, показываем обычный режим
  if (selectedPost && !showInteractivePost) {
    return (
      <MirrorGradientContainer className="page-layout-container page-container posts-mode">
        <div className="page-main-area">
          <div className="page-content-wrapper">
            <div className="page-main-panel relative">
              <Suspense fallback={<div className="text-center p-8">Загрузка деталей поста...</div>}>
                <LazyPostDetail post={selectedPost} onBack={handleBackToList} />
              </Suspense>
            </div>
          </div>
        </div>
      </MirrorGradientContainer>
    );
  }

  return (
    <MirrorGradientContainer className="page-layout-container page-container posts-mode">
      <div className="page-main-area">
        <div className="page-content-wrapper">
          <div className="page-main-panel relative">
            {/* Фиксированные кнопки через портал, чтобы не прокручивались с контентом */}
            {typeof document !== 'undefined' && ReactDOM.createPortal(
              <>
                <div style={{ position: 'fixed', left: 88, top: '50%', transform: 'translateY(-50%)', zIndex: 1200 }}>
                  <button
                    className="page-side-button left"
                    onClick={() => setShowCreateModal(true)}
                    title="Создать пост"
                    style={{ width: 47, height: 47, borderRadius: 9999, background: '#ffffff', border: '2px solid #8E9093' }}
                  >
                    <FaPlus className="text-gray-600" size={20} />
                  </button>
                </div>
                <div style={{ position: 'fixed', right: 17, top: '50%', transform: 'translateY(-50%)', zIndex: 1200 }}>
                  <button
                    className="page-side-button right"
                    onClick={() => setShowAdsPanel(true)}
                    title="Реклама для бизнеса"
                    style={{ width: 47, height: 47, borderRadius: 9999, background: '#ffffff', border: '2px solid #0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <img src={AdsIcon} alt="Реклама" style={{ width: 24, height: 24 }} />
                  </button>
                </div>
              </>,
              document.body
            )}

            {/* Основной контент */}
            <div className="p-6" style={{ minHeight: '100%' }}>
              <div className="mx-auto w-full max-w-4xl">
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-4">Лента контента</h1>
                
                {/* Фильтры по типу контента */}
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={() => setContentFilter('all')}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      contentFilter === 'all'
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Вся лента
                  </button>
                  <button
                    onClick={() => setContentFilter('post')}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      contentFilter === 'post'
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Посты
                  </button>
                  <button
                    onClick={() => setContentFilter('guide')}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      contentFilter === 'guide'
                        ? 'bg-orange-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Путеводители
                  </button>
                </div>
              </div>

              {/* Список постов */}
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <FaFileAlt className="w-8 h-8 text-gray-400 animate-pulse" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Загрузка постов...</h3>
                  </div>
                ) : posts.length > 0 ? (
                  posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      expanded={!!expandedPosts[post.id]}
                      onToggleExpand={() => handlePostClick(post)}
                      onReaction={async (postId: string, emoji: string) => {
                        try {
                          await toggleReaction(postId, emoji);
                          // Обновляем локальный список постов
                          setPosts(prev => prev.map(p => 
                            p.id === postId 
                              ? { ...p, reactions: p.reactions || [] } // Обновление будет через API
                              : p
                          ));
                        } catch (error) {
                          console.error('Ошибка при добавлении реакции:', error);
                        }
                      }}
                      onLike={(postId: string) => {
                        // TODO: Реализовать лайк
                      }}
                      onComment={(postId: string) => {
                        // TODO: Реализовать комментарии
                      }}
                      onShare={(postId: string) => {
                        // TODO: Реализовать шаринг
                      }}
                    />
                  ))
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <FaEdit className="w-8 h-8 text-gray-400" />
                </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Пока нет постов</h3>
                    <p className="text-gray-600">Создайте первый пост, нажав на кнопку справа</p>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Модальное окно создания поста */}
      <CreatePostModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onPostCreated={handlePostCreated}
      />

      {/* Модальное окно конструктора постов */}
      {/* Центрированный модальный блок: реклама */}
      {showAdsPanel && (
        <>
          <div
            onClick={() => setShowAdsPanel(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.45)',
              backdropFilter: 'blur(2px)',
              zIndex: 999
            }}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Рекламные возможности"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 'min(820px, 92vw)',
              maxHeight: '86vh',
              background: 'linear-gradient(180deg, #ffffff 0%, #fafafa 100%)',
              borderRadius: 16,
              boxShadow: '0 25px 60px rgba(0,0,0,0.25), 0 10px 25px rgba(0,0,0,0.12)',
              zIndex: 1000,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid #e5e7eb'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '18px 20px', borderBottom: '1px solid #e5e7eb', background: 'linear-gradient(90deg, #f8fafc, #ffffff)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src={AdsIcon} alt="Реклама" style={{ width: 36, height: 36, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.15))' }} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 18, color: '#0f172a' }}>Продвижение на ГеоБлог.рф</div>
                  <div style={{ fontSize: 12, color: '#475569' }}>Нативная реклама рядом с маршрутами, метками и гидами</div>
                </div>
              </div>
              <button onClick={() => setShowAdsPanel(false)} className="text-gray-500 hover:text-gray-700" style={{ marginLeft: 'auto', fontSize: 22, lineHeight: 1 }}>×</button>
            </div>
            <div style={{ padding: 20, overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Преимущества</div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, color: '#334155' }}>
                    <li style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                      <span>•</span>
                      <span><b>Живые пользователи</b>: аудитория путешественников и локальных жителей.</span>
                    </li>
                    <li style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                      <span>•</span>
                      <span><b>Конверсия</b>: нативные блоки приводят тёплый трафик.</span>
                    </li>
                    <li style={{ display: 'flex', gap: 10, marginBottom: 0 }}>
                      <span>•</span>
                      <span><b>Гео‑релевантность</b>: показы рядом с точками интереса и маршрутами.</span>
                    </li>
                  </ul>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Форматы</div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, color: '#334155' }}>
                    <li style={{ marginBottom: 8 }}>— Пост‑реклама в ленте (фото/галерея, карта, CTA)</li>
                    <li style={{ marginBottom: 8 }}>— Закреп у геометки/маршрута</li>
                    <li>— Блок «Полезно рядом» в гиде</li>
                  </ul>
                </div>
                <div style={{ gridColumn: '1 / -1', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Как начать</div>
                  <ol style={{ paddingLeft: 18, color: '#334155', marginBottom: 12 }}>
                    <li style={{ marginBottom: 6 }}>Выберите формат и бюджет</li>
                    <li style={{ marginBottom: 6 }}>Добавьте фото и укажите адрес/метку на карте</li>
                    <li>Запустите — модерация до 1 часа</li>
                  </ol>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      onClick={() => { alert('Заявка на рекламу отправлена. Мы свяжемся с вами.'); setShowAdsPanel(false); }}
                      style={{
                        background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 10,
                        padding: '10px 14px',
                        fontWeight: 700,
                        boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)'
                      }}
                    >Запустить рекламу</button>
                    <button
                      onClick={() => { alert('Мы свяжемся с вами для настройки кампании.'); setShowAdsPanel(false); }}
                      style={{
                        background: '#0f172a',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 10,
                        padding: '10px 14px',
                        fontWeight: 700
                      }}
                    >Связаться с менеджером</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </MirrorGradientContainer>
  );
};

export default PostsPage;