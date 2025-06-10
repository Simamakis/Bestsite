import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="header">
      <div className="logo">
        <i className="fas fa-globe-americas"></i>
        <span className="ml-3 text-xl font-montserrat font-bold">Horizon Explorer</span>
      </div>
      
      <div className="search-bar relative">
        <input 
          type="text" 
          placeholder="Искать места, людей, #хэштеги..." 
          className="w-full"
        />
        <button className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors">
          <i className="fas fa-search"></i>
        </button>
      </div>
      
      <div className="nav-icons">
        <button className="icon-btn relative">
          <i className="fas fa-bell text-xl"></i>
          <span className="badge">3</span>
        </button>
        <button className="icon-btn relative">
          <i className="fas fa-comments text-xl"></i>
          <span className="badge">5</span>
        </button>
        <div 
          className="user-avatar"
          style={{backgroundImage: 'url("https://via.placeholder.com/40/29BFB5/FFFFFF?text=A")'}}
        ></div>
      </div>
    </header>
  );
};

export default Header; 