import React from 'react';
import styled from 'styled-components';

const LegendModal = styled.div`
  position: fixed;
  bottom: 80px;
  right: 30px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.18);
  padding: 24px 32px;
  z-index: 2000;
  min-width: 260px;
  max-width: 350px;
`;

const CloseBtn = styled.button`
  position: absolute;
  top: 8px;
  right: 12px;
  background: none;
  border: none;
  font-size: 1.3em;
  color: #888;
  cursor: pointer;
`;

const LegendRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
`;

const IconCircle = styled.span<{ bg: string }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${props => props.bg};
  color: #fff;
  font-size: 1.2em;
`;

const MapLegend: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <LegendModal>
    <CloseBtn onClick={onClose}>&times;</CloseBtn>
    <h3 style={{marginBottom: 16}}>Легенда карты</h3>
    <LegendRow>
      <IconCircle bg="#3498db"><i className="fas fa-map-marker-alt"></i></IconCircle>
      <span>Достопримечательность</span>
    </LegendRow>
    <LegendRow>
      <IconCircle bg="#e74c3c"><i className="fas fa-utensils"></i></IconCircle>
      <span>Ресторан</span>
    </LegendRow>
    <LegendRow>
      <IconCircle bg="#27ae60"><i className="fas fa-tree"></i></IconCircle>
      <span>Природа</span>
    </LegendRow>
    <LegendRow>
      <IconCircle bg="#e67e22"><i className="fas fa-map-pin"></i></IconCircle>
      <span>Пользовательская метка</span>
    </LegendRow>
    <LegendRow>
      <span className="marker-cluster" style={{background:'#3498db',width:32,height:32,display:'inline-flex',alignItems:'center',justifyContent:'center'}}>5</span>
      <span>Кластер меток (количество)</span>
    </LegendRow>
    <LegendRow>
      <span style={{display:'inline-block',width:32,height:32,borderRadius:'50%',background:'#fff',border:'2px solid #e67e22',boxShadow:'0 0 8px orange',marginRight:8}}></span>
      <span>“Горячая” метка</span>
    </LegendRow>
    {/* Добавь свои эмодзи/смайлики, если нужно */}
  </LegendModal>
);

export default MapLegend;

export const markerCategoryStyles: {
  [key: string]: { color: string; icon: string; user?: boolean }
} = {
  attraction: { color: '#3498db', icon: 'fa-map-marker-alt' },
  restaurant: { color: '#e74c3c', icon: 'fa-utensils' },
  nature: { color: '#27ae60', icon: 'fa-tree' },
  user_poi: { color: '#e67e22', icon: 'fa-map-pin', user: true },
  default: { color: '#888', icon: 'fa-map-marker-alt' }
};
