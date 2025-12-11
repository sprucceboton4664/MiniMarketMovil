import React from 'react';
import Svg, { Path, Circle, Rect, Line } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Casa (bi-house-fill)
export const HouseIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {/* Techo */}
    <Path d="M3 12L12 3L21 12" />
    {/* Chimenea */}
    <Rect x="18" y="5" width="2.5" height="4" rx="0.5" />
    {/* Paredes y puerta */}
    <Path d="M3 12V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V12" />
    {/* Línea horizontal del techo */}
    <Line x1="3" y1="12" x2="21" y2="12" />
  </Svg>
);

// Mochila (bi-backpack-fill)
export const BackpackIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M8 2a2 2 0 0 0-2 2v1H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2V4a2 2 0 0 0-2-2h-8zm2 2h4v1h-4V4zm-2 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm10 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />
  </Svg>
);

// Persona (bi-person-fill)
export const PersonIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 12c-5 0-8 2.5-8 5v3h16v-3c0-2.5-3-5-8-5z" />
  </Svg>
);

// Personas (bi-people-fill)
export const PeopleIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm6 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM2 14c0-2 3-4 7-4s7 2 7 4v4H2v-4zm12 0c0-2 3-4 7-4s7 2 7 4v4h-14v-4z" />
  </Svg>
);

// Plus (bi-plus)
export const PlusIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
    <Line x1="12" y1="5" x2="12" y2="19" />
    <Line x1="5" y1="12" x2="19" y2="12" />
  </Svg>
);

// Avioncito (bi-send)
export const SendIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M16.6915026,12.4744748 L3.50612381,13.2599618 C3.19218622,13.2599618 3.03521743,13.4170592 3.03521743,13.5741566 L1.15159189,20.0151496 C0.8376543,20.8006365 0.99,21.89 1.77946707,22.52 C2.41,22.99 3.50612381,23.1 4.13399899,22.8429026 L21.714504,14.0454487 C22.6563168,13.5741566 23.1272231,12.6315722 22.9702544,11.6889879 L4.13399899,1.16151496 C3.34915502,0.9 2.40734225,1.00636533 1.77946707,1.4776575 C0.994623095,2.10604706 0.837654326,3.0486314 1.15159189,3.98721575 L3.03521743,10.4282088 C3.03521743,10.5853061 3.19218622,10.7424035 3.50612381,10.7424035 L16.6915026,11.5278905 C16.6915026,11.5278905 17.1624089,11.5278905 17.1624089,12.0991827 C17.1624089,12.6704748 16.6915026,12.4744748 16.6915026,12.4744748 Z" />
  </Svg>
);

// Bicicleta (bi-bicycle)
export const BicycleIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
    {/* Rueda izquierda */}
    <Circle cx="5" cy="17" r="4" />
    {/* Rueda derecha */}
    <Circle cx="19" cy="17" r="4" />
    {/* Marco principal - triángulo */}
    <Path d="M12 6L5 17M12 6L19 17" />
    {/* Tubo horizontal superior */}
    <Path d="M12 6L18 6" />
    {/* Manillar */}
    <Path d="M18 6L20 4" />
    {/* Asiento */}
    <Path d="M12 6L12 4" />
    {/* Pedales y cadena */}
    <Circle cx="12" cy="12" r="1.5" fill={color} />
    {/* Tubo inferior */}
    <Path d="M12 12L5 17" />
    <Path d="M12 12L19 17" />
  </Svg>
);

// Reloj (bi-clock-fill)
export const ClockIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
  </Svg>
);

// Carrito (bi-cart3)
export const CartIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="9" cy="21" r="1" />
    <Circle cx="20" cy="21" r="1" />
    <Path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </Svg>
);

// Checklist (bi-card-checklist)
export const ChecklistIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <Rect x="3" y="3" width="18" height="18" rx="2" />
    <Path d="M7 10l2 2 4-4M7 16l2 2 4-4M15 10h2M15 16h2" />
  </Svg>
);

// Menos (bi-dash) - con bordes redondeados
export const MinusIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round">
    <Line x1="4" y1="12" x2="20" y2="12" />
  </Svg>
);

// Cerrar (bi-x)
export const CloseIcon = ({ size = 24, color = '#000' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Line x1="18" y1="6" x2="6" y2="18" />
    <Line x1="6" y1="6" x2="18" y2="18" />
  </Svg>
);
