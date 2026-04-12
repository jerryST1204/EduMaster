import { useState, useEffect } from 'react';
import './index.css';

const API_URL = 'http://localhost:3000';

function App() {
  const [courses, setCourses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null);
  
  // Auth state
  const [user, setUser] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Cart state
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  // Review & Instructor state
  const [activeCourseReviews, setActiveCourseReviews] = useState(null);
  const [activeInstructor, setActiveInstructor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });

  // My Courses state
  const [viewMode, setViewMode] = useState('all'); // 'all' or 'my-courses'
  const [myCourses, setMyCourses] = useState([]);
  const [activeLessonCourse, setActiveLessonCourse] = useState(null); // to view lessons

  const fetchData = async () => {
    try {
      setLoading(true);
      const [coursesRes, catRes] = await Promise.all([
        fetch(`${API_URL}/api/courses`),
        fetch(`${API_URL}/api/categories`)
      ]);
      const coursesData = await coursesRes.json();
      const catData = await catRes.json();
      setCourses(coursesData);
      setCategories(catData);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyCourses = async () => {
    if(!user) return;
    try {
      const res = await fetch(`${API_URL}/api/my-courses/${user._id}`);
      const data = await res.json();
      setMyCourses(data);
    } catch (err) {
      console.error('Lỗi tải khóa học của tôi:', err);
    }
  };

  useEffect(() => {
    fetchData();
    const savedUser = localStorage.getItem('user');
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  useEffect(() => {
    if (user && viewMode === 'my-courses') fetchMyCourses();
  }, [user, viewMode]);

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isRegisterMode ? '/api/register' : '/api/login';
      const bodyData = isRegisterMode ? { name, email, password } : { email, password };
      
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      
      const data = await res.json();
      if (res.ok) {
        setUser(data);
        localStorage.setItem('user', JSON.stringify(data));
        setShowLogin(false);
        setLoginError('');
      } else {
        setLoginError(data.error || (isRegisterMode ? 'Lỗi đăng ký' : 'Sai thông tin đăng nhập'));
      }
    } catch (err) {
      setLoginError('Lỗi kết nối máy chủ');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setViewMode('all');
    localStorage.removeItem('user');
  };

  const addToCart = (course) => {
    if(!user) return setShowLogin(true);
    // Avoid re-buying if already purchased
    const alreadyOwns = myCourses.find(c => c._id === course._id);
    if(viewMode === 'my-courses' || alreadyOwns) return alert('Bạn đã sở hữu khóa học này rồi!');

    if (!cart.find(c => c._id === course._id)) {
      setCart([...cart, course]);
      setShowCart(true);
    } else {
      alert('Khóa học này đã có trong giỏ hàng!');
    }
  };

  const removeFromCart = (id) => setCart(cart.filter(c => c._id !== id));
  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price), 0).toFixed(2);

  const handleCheckout = async () => {
    try {
      const res = await fetch(`${API_URL}/api/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user._id, course_ids: cart.map(c => c._id) })
      });
      if(res.ok) {
        alert('Thanh toán thành công! Bạn có thể xem trong "Khóa học của tôi".');
        setCart([]);
        setShowCart(false);
        fetchMyCourses();
      }
    } catch(err) {
      alert('Lỗi thanh toán');
    }
  };

  const openReviews = async (course) => {
    setActiveCourseReviews(course);
    const res = await fetch(`${API_URL}/api/reviews/${course._id}`);
    const data = await res.json();
    setReviews(data);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if(!user) return setShowLogin(true);
    try {
      const res = await fetch(`${API_URL}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          course_id: activeCourseReviews._id, 
          user_id: user._id, 
          rating: Number(newReview.rating), 
          comment: newReview.comment 
        })
      });
      if (res.ok) {
        const rev = await res.json();
        setReviews([rev, ...reviews]);
        setNewReview({rating: 5, comment: ''});
        fetchData(); 
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch(err) {
      alert('Lỗi khi gửi đánh giá');
    }
  };

  let renderedCourses = [];
  if (viewMode === 'all') {
    renderedCourses = activeCategory 
      ? courses.filter(c => c.category_id && c.category_id._id === activeCategory)
      : courses;
  } else {
    renderedCourses = myCourses; // purchased courses
  }

  if (searchQuery.trim() !== '') {
    renderedCourses = renderedCourses.filter(c => 
      c.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  return (
    <>
      <nav className="navbar">
        <div className="logo" onClick={() => setViewMode('all')}>EduMaster</div>
        
        <div className="search-bar">
          <input 
            type="text" 
            placeholder="Tìm kiếm khóa học bạn muốn..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="user-actions">
          {user ? (
            <>
              <button className="btn-cart" onClick={() => setViewMode('my-courses')} style={{background: 'rgba(16, 185, 129, 0.2)', borderColor: 'var(--accent)'}}>
                📚 Khóa học của tôi
              </button>
              <button className="btn-cart" onClick={() => setShowCart(true)}>
                🛒 Giỏ hàng ({cart.length})
              </button>
              <div className="user-profile">
                <div className="avatar">{user.name.charAt(0)}</div>
                <span>{user.name}</span>
                <button className="btn-logout" onClick={handleLogout}>Đăng xuất</button>
              </div>
            </>
          ) : (
            <button className="btn-login" onClick={() => setShowLogin(true)}>Đăng nhập / Đăng ký</button>
          )}
        </div>
      </nav>

      <div className="app-layout">
        <aside className="sidebar">
          {viewMode === 'all' && (
            <>
              <h3>Phân loại khóa học</h3>
              <ul className="category-list">
                <li 
                  className={`category-item ${!activeCategory ? 'active' : ''}`}
                  onClick={() => setActiveCategory(null)}
                >
                  Tất cả các khóa học
                </li>
                {categories.map(cat => (
                  <li 
                    key={cat._id}
                    className={`category-item ${activeCategory === cat._id ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat._id)}
                  >
                    {cat.name}
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>

        <main className="main-content">
          <div className="section-header">
            <h2>{viewMode === 'all' ? 'Khóa học nổi bật' : '📌 Không gian học tập của bạn'}</h2>
            <p style={{color: 'var(--text-muted)'}}>
              {viewMode === 'all' ? 'Khám phá những khóa học đánh giá cao nhất.' : 'Cùng tiếp tục học các khóa học bạn đã tham gia nhé.'}
            </p>
          </div>

          {loading ? (
            <div style={{textAlign: 'center', marginTop: '3rem', color: 'var(--text-muted)'}}>
              <h3>Đang tải dữ liệu khóa học...</h3>
            </div>
          ) : renderedCourses.length === 0 ? (
            <div style={{textAlign: 'center', marginTop: '3rem', color: 'var(--text-muted)'}}>
              <h3>{viewMode === 'all' ? 'Hiện tại chưa có khóa học nào thuộc danh mục này.' : 'Bạn chưa mua khóa học nào cả!'}</h3>
            </div>
          ) : (
            <div className="courses-grid">
              {renderedCourses.map((course, idx) => (
                <div className="course-card" key={course._id} style={{ animationDelay: `${(idx % 10) * 0.1}s` }}>
                  <div className="course-content">
                    <span className="course-badge" style={{background: viewMode === 'my-courses' ? 'rgba(16, 185, 129, 0.2)' : ''}}>
                      {viewMode === 'my-courses' ? 'ĐÃ TRẢ PHÍ' : (course.category_id && course.category_id.name) ? course.category_id.name : 'Unknown'}
                    </span>
                    
                    <h2 className="course-title" onClick={() => openReviews(course)}>{course.title}</h2>
                    
                    <div 
                      className="course-instructor" 
                      onClick={(e) => { e.stopPropagation(); setActiveInstructor(course.instructor_id); }}
                      style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', padding: '0.2rem 0' }}
                    >
                      {course.instructor_id?.avatar ? (
                        <img src={course.instructor_id.avatar} alt="Avatar" style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} />
                      ) : (
                        <span>👨‍🏫</span>
                      )}
                      <span>Giảng viên: <strong style={{color: 'var(--primary)', textDecoration: 'underline'}}>{course.instructor_id ? course.instructor_id.name : 'Ẩn danh'}</strong></span>
                    </div>

                    <div className="course-rating" onClick={() => openReviews(course)}>
                      <span className="rating-text">{course.rating || '4.8'}</span>
                      <div className="stars">
                        {'★'.repeat(Math.round(course.rating || 5))}{'☆'.repeat(5 - Math.round(course.rating || 5))}
                      </div>
                      <span className="review-count">({course.reviewCount || 0} bài đánh giá)</span>
                    </div>

                    <div className="course-bottom">
                      {viewMode === 'my-courses' ? (
                        <span className="course-price" style={{color: 'var(--accent)'}}>0%</span>
                      ) : (
                        <span className="course-price">${Number(course.price).toFixed(2)}</span>
                      )}
                      <button 
                        className="btn-buy" 
                        style={viewMode === 'my-courses' ? {background: 'var(--accent)'} : {}}
                        onClick={() => {
                          if(viewMode === 'my-courses') {
                            setActiveLessonCourse(course);
                          } else {
                            addToCart(course);
                          }
                        }}
                      >
                        {viewMode === 'my-courses' ? '📝 VÀO HỌC' : 'Tham gia'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Slide-over UI cho Việc xem khóa học (Học Nhúng Lessons) */}
      {activeLessonCourse && (
        <>
          <div className="modal-overlay" onMouseDown={(e) => { if(e.target === e.currentTarget) setActiveLessonCourse(null); }} style={{backdropFilter: 'blur(5px)', zIndex: 150}}></div>
          <div className="slide-over" style={{width: '600px', maxWidth: '100vw'}}>
            <div className="slide-over-header">
              <h2>Đang học: {activeLessonCourse.title}</h2>
              <button className="close-slide" onClick={() => setActiveLessonCourse(null)}>&times;</button>
            </div>
            
            <div style={{background: 'rgba(0,0,0,0.5)', height: '220px', borderRadius: '12px', display:'flex', alignItems:'center', justifyContent:'center', marginBottom: '1.5rem'}}>
              <h3 style={{color: '#a5b4fc'}}>▶ Trình phát Video</h3>
            </div>

            <h3 style={{marginBottom: '1rem'}}>Danh sách Bài giảng ({activeLessonCourse.lessons?.length || 0})</h3>
            
            {!activeLessonCourse.lessons || activeLessonCourse.lessons.length === 0 ? (
               <p style={{color: 'var(--text-muted)'}}>Khóa học này đang cập nhật bài giảng.</p>
             ) : (
                activeLessonCourse.lessons.map(lesson => (
                 <div className="review-item" key={lesson._id} style={{display:'flex', justifyContent:'space-between', cursor:'pointer'}}>
                   <div>
                     <span style={{fontWeight:'bold', color:'white'}}>{lesson.order}. {lesson.title}</span>
                   </div>
                   <span style={{color: 'var(--accent)'}}>{lesson.duration} phút ⏳</span>
                 </div>
               ))
             )}
          </div>
        </>
      )}

      {/* Cart Slide-over */}
      {showCart && (
        <>
          <div className="modal-overlay" onMouseDown={(e) => { if(e.target === e.currentTarget) setShowCart(false); }} style={{backdropFilter: 'none', background: 'rgba(0,0,0,0.4)', zIndex: 150}}></div>
          <div className="slide-over">
            <div className="slide-over-header">
              <h2>🛒 Giỏ hàng của bạn</h2>
              <button className="close-slide" onClick={() => setShowCart(false)}>&times;</button>
            </div>
            
            {cart.length === 0 ? (
              <p style={{color: 'var(--text-muted)'}}>Giỏ hàng đang trống.</p>
            ) : (
              <>
                {cart.map(item => (
                  <div className="cart-item" key={item._id}>
                    <div className="cart-info">
                      <h4>{item.title}</h4>
                      <span className="cart-price">${Number(item.price).toFixed(2)}</span>
                    </div>
                    <button className="cart-remove" onClick={() => removeFromCart(item._id)}>Xóa</button>
                  </div>
                ))}
                
                <div className="cart-total">
                  <span>Tổng thanh toán:</span>
                  <span style={{color: 'white'}}>${cartTotal}</span>
                </div>
                <button className="checkout-btn" onClick={handleCheckout}>
                  Thanh Toán Ngay
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Review Slide-over */}
      {activeCourseReviews && (
         <>
         <div className="modal-overlay" onMouseDown={(e) => { if(e.target === e.currentTarget) setActiveCourseReviews(null); }} style={{backdropFilter: 'none', background: 'rgba(0,0,0,0.4)', zIndex: 150}}></div>
         <div className="slide-over">
           <div className="slide-over-header">
             <h2>Đánh giá Khóa học</h2>
             <button className="close-slide" onClick={() => setActiveCourseReviews(null)}>&times;</button>
           </div>
           <h3 style={{marginBottom: '1rem', lineHeight: '1.3'}}>{activeCourseReviews.title}</h3>
           
           <div className="review-list">
             {reviews.length === 0 ? (
               <p style={{color: 'var(--text-muted)'}}>Chưa có bài đánh giá nào.</p>
             ) : (
               reviews.map(rev => (
                 <div className="review-item" key={rev._id}>
                   <div className="review-header">
                     <span className="reviewer-name">{rev.user_id ? rev.user_id.name : 'Người ẩn danh'}</span>
                     <span className="stars">{'★'.repeat(rev.rating)}{'☆'.repeat(5-rev.rating)}</span>
                   </div>
                   <div className="review-comment">{rev.comment}</div>
                 </div>
               ))
             )}
           </div>

           <form className="review-form" onSubmit={submitReview}>
             <h3>Viết đánh giá của bạn</h3>
             <select 
               value={newReview.rating} 
               onChange={e => setNewReview({...newReview, rating: e.target.value})}
             >
               <option value="5">⭐⭐⭐⭐⭐ Tuyệt vời (5 Sao)</option>
               <option value="4">⭐⭐⭐⭐ Rất tốt (4 Sao)</option>
               <option value="3">⭐⭐⭐ Tạm được (3 Sao)</option>
               <option value="2">⭐⭐ Kém (2 Sao)</option>
               <option value="1">⭐ Tệ (1 Sao)</option>
             </select>
             <textarea 
               placeholder="Hãy chia sẻ cảm nghĩ của bạn về khóa học này nhé..." 
               value={newReview.comment}
               onChange={e => setNewReview({...newReview, comment: e.target.value})}
               required
             />
             <button type="submit" className="btn-submit">GỬI ĐÁNH GIÁ</button>
           </form>
         </div>
       </>
      )}

      {/* Instructor Slide-over */}
      {activeInstructor && (
        <>
          <div className="modal-overlay" onMouseDown={(e) => { if(e.target === e.currentTarget) setActiveInstructor(null); }} style={{backdropFilter: 'none', background: 'rgba(0,0,0,0.4)', zIndex: 150}}></div>
          <div className="slide-over">
            <div className="slide-over-header">
              <h2>Thông tin Giảng viên</h2>
              <button className="close-slide" onClick={() => setActiveInstructor(null)}>&times;</button>
            </div>
            
            <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
              <img src={activeInstructor.avatar || `https://ui-avatars.com/api/?name=${activeInstructor.name}&background=random`} alt={activeInstructor.name} style={{ width: '120px', height: '120px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--accent)' }} />
              <h3 style={{ marginTop: '1rem', fontSize: '1.5rem', color: 'white' }}>{activeInstructor.name}</h3>
              <p style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{activeInstructor.expertise || 'Giảng viên cấp cao'}</p>
            </div>
            
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'space-around', background: 'var(--surface)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ textAlign: 'center' }}>
                <span style={{ display: 'block', fontSize: '1.5rem', fontWeight: 'bold', color: '#fbbf24' }}>{activeInstructor.rating || 5.0} ⭐</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Đánh giá trung bình</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <span style={{ display: 'block', fontSize: '1.5rem', fontWeight: 'bold', color: 'white' }}>{(activeInstructor.students_count || 0).toLocaleString()}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Học viên</span>
              </div>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <h4 style={{ color: '#a5b4fc', marginBottom: '0.5rem' }}>Giới thiệu đôi nét:</h4>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', fontSize: '0.95rem' }}>{activeInstructor.bio || 'Giảng viên chưa cập nhật thông tin giới thiệu.'}</p>
            </div>
            
            <div style={{ marginTop: '2rem' }}>
              <h4 style={{ color: '#a5b4fc', marginBottom: '0.5rem' }}>Thông tin liên hệ:</h4>
              <p style={{ color: 'var(--text-muted)' }}>📧 Email: {activeInstructor.email || 'Ẩn'}</p>
            </div>
          </div>
        </>
      )}

      {/* Login / Register Modal Overlay */}
      {showLogin && (
        <div className="modal-overlay" onMouseDown={(e) => { if(e.target === e.currentTarget) setShowLogin(false); }}>
          <div className="modal" onClick={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()}>
            <button className="close-modal" onClick={() => setShowLogin(false)}>&times;</button>
            <h2>EduMaster</h2>
            <p>{isRegisterMode ? 'Đăng ký tài khoản Học viên mới' : 'Đăng nhập để xem khóa học'}</p>
            <form onSubmit={handleAuth}>
              {isRegisterMode && (
                <div className="input-group">
                  <input 
                    type="text" 
                    placeholder="Họ và tên" 
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required 
                  />
                </div>
              )}
              <div className="input-group">
                 <input 
                  type="email" 
                  placeholder={isRegisterMode ? "Email của bạn" : "Email đã đăng ký"} 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required 
                />
              </div>
              <div className="input-group">
                <input 
                  type="password" 
                  placeholder={isRegisterMode ? "Tạo mật khẩu" : "Mật khẩu"} 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required 
                />
              </div>
              {loginError && <p style={{color: '#ef4444', marginBottom: '1rem', fontSize: '0.9rem'}}>{loginError}</p>}
              <button type="submit" className="btn-submit">
                {isRegisterMode ? 'ĐĂNG KÝ NGAY' : 'ĐĂNG NHẬP'}
              </button>
            </form>
            <p style={{marginTop: '1.5rem', fontSize: '0.9rem'}}>
              {isRegisterMode ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
              <span 
                style={{color: 'var(--primary)', cursor: 'pointer', fontWeight: 'bold'}}
                onClick={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setLoginError('');
                }}
              >
                {isRegisterMode ? 'Đăng nhập' : 'Đăng ký'}
              </span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
