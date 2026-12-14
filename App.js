import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { Text, View, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator, TouchableOpacity, TextInput, Modal, Linking, Platform, StatusBar, KeyboardAvoidingView, Image, Animated, RefreshControl, PanResponder, useWindowDimensions } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import { Feather } from '@expo/vector-icons';
import { createClient } from '@supabase/supabase-js';
import { NavigationContainer, DefaultTheme, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import OneSignal from 'react-onesignal';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Conexión a Supabase
const supabaseUrl = 'https://clspbwuvzqnzkvnaafzo.supabase.co';
const supabaseKey = 'sb_publishable_QThR0YIh1opBm9vLBKrjCw_4cv3grQE';
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

let usuarioActivoGlobal = null;
let rolUsuarioActivoGlobal = null;
let encargadoGlobal = []; // áreas que administra: 'ninos', 'anexo', 'peticiones'
let avisosApagadosGlobal = []; // áreas que el admin general silenció
// ¿Puede administrar esta área? El administrador general puede todo
const puedeArea = (area) => rolUsuarioActivoGlobal === 'administrador' || (encargadoGlobal || []).includes(area);
// ¿Ve la opción «Administración»? Admin general, encargado de clases de niños, de peticiones o de jóvenes
const puedeAdministrar = () => puedeArea('ninos') || puedeArea('peticiones') || puedeArea('jovenes') || puedeArea('anexo');
// ¿Le llegan los avisos de esta área? Admin general: si no la apagó. Encargado: siempre los de su área
const recibeAvisosArea = (area) => (rolUsuarioActivoGlobal === 'administrador' && !(avisosApagadosGlobal || []).includes(area)) || (encargadoGlobal || []).includes(area);
// Guarda en memoria los datos de acceso de quien inició sesión
const guardarAccesoGlobal = (m) => {
  rolUsuarioActivoGlobal = m ? m.rol : null;
  encargadoGlobal = (m && m.encargado) || [];
  avisosApagadosGlobal = (m && m.avisos_apagados) || [];
};

// Contexto Global para el Tema
const ThemeContext = createContext();

// Paleta de Colores Dinámica
const getColors = (isDark) => ({
  background: isDark ? '#1C1B19' : '#EAE9E5',
  cardBg: isDark ? '#2A2927' : '#FFFFFF',
  cardBorder: isDark ? '#3C3A36' : '#D6D3CC',
  textMain: isDark ? '#F2F0EA' : '#2B2A27',
  textSub: isDark ? '#B9B6AE' : '#5B5A56',
  inputBg: isDark ? '#2A2927' : '#FFFFFF',
  inputBorder: isDark ? '#4A4742' : '#D6D3CC',
  inputText: isDark ? '#F2F0EA' : '#2B2A27',
});

// Paleta "pastel apagado" para las tarjetas del menú principal
const PALETA_MENU = {
  claro: {
    'Clases de niños': { fondo: '#A9CFC8', texto: '#1F4F4A' },
    'Predicaciones': { fondo: '#C6BCDD', texto: '#3E3360' },
    'Anuncios': { fondo: '#E8C57A', texto: '#5A4010' },
    'Petición': { fondo: '#D6A5AF', texto: '#5C2433' },
    'Calendario': { fondo: '#B3C3CE', texto: '#26404F' },
    'Niños': { fondo: '#D6A5AF', texto: '#5C2433' },
    'Pre adolescentes': { fondo: '#E8C57A', texto: '#5A4010' },
    'Adolescentes': { fondo: '#A9CFC8', texto: '#1F4F4A' },
    'Cuneros': { fondo: '#B9CBE0', texto: '#24405F' },
    'Cuneros tarde': { fondo: '#D5BFA8', texto: '#5A3E22' },
    'Tarde 4 a 8': { fondo: '#E3B59B', texto: '#5E3420' },
    'Tarde 9 a 12': { fondo: '#B7C9A8', texto: '#34472A' },
    'Coritos': { fondo: '#D9B8C9', texto: '#55304A' },
    'Usuarios': { fondo: '#F3D9A8', texto: '#6B4A12' },
        'Cena': { fondo: '#CFA7A7', texto: '#5A2626' },
    'Anexo': { fondo: '#F4B27C', texto: '#6B330C' },
    'Jóvenes': { fondo: '#C9CE8E', texto: '#44481A' },
    'Visitas': { fondo: '#E6C3A0', texto: '#5A3A1A' },
    'Respaldo': { fondo: '#CFCAC0', texto: '#3E3A33' },
    'Bautismos': { fondo: '#A8C8E6', texto: '#1D3D5E' },
  },
  oscuro: {
    'Clases de niños': { fondo: '#8FB9B1', texto: '#173B37' },
    'Predicaciones': { fondo: '#B0A4CE', texto: '#2E2550' },
    'Anuncios': { fondo: '#D9B15F', texto: '#45300A' },
    'Petición': { fondo: '#C58C98', texto: '#4A1B28' },
    'Calendario': { fondo: '#9DB0BD', texto: '#1B3341' },
    'Niños': { fondo: '#C58C98', texto: '#4A1B28' },
    'Pre adolescentes': { fondo: '#D9B15F', texto: '#45300A' },
    'Adolescentes': { fondo: '#8FB9B1', texto: '#173B37' },
    'Cuneros': { fondo: '#9FB5CF', texto: '#18324F' },
    'Cuneros tarde': { fondo: '#C4AA90', texto: '#45301A' },
    'Tarde 4 a 8': { fondo: '#D29F84', texto: '#4A2614' },
    'Tarde 9 a 12': { fondo: '#A0B591', texto: '#26381D' },
    'Coritos': { fondo: '#C7A0B4', texto: '#422238' },
    'Usuarios': { fondo: '#DFC18C', texto: '#4A3208' },
        'Cena': { fondo: '#B98E8E', texto: '#3E1717' },
    'Anexo': { fondo: '#E39A5E', texto: '#4A2006' },
    'Jóvenes': { fondo: '#B2B873', texto: '#33370F' },
    'Visitas': { fondo: '#D2AC86', texto: '#45290F' },
    'Respaldo': { fondo: '#B5AFA4', texto: '#2B2823' },
    'Bautismos': { fondo: '#8CB2D6', texto: '#13304D' },
  },
};

// Función para obtener el color dinámico del grupo
const getThemeColors = (grupo, isDark) => {
  switch (grupo) {
    case 'Niños':
      return { main: '#FFB7A1', textDark: isDark ? '#FFB7A1' : '#D96E53', bgLight: isDark ? 'rgba(255, 183, 161, 0.1)' : '#FFF0EC' };
    case 'Pre adolescentes':
      return { main: '#EFBC68', textDark: isDark ? '#EFBC68' : '#C48B29', bgLight: isDark ? 'rgba(239, 188, 104, 0.1)' : '#FDF6EB' };
    case 'Adolescentes':
      return { main: '#919F89', textDark: isDark ? '#919F89' : '#6A7A61', bgLight: isDark ? 'rgba(145, 159, 137, 0.1)' : '#EEF1ED' };
    case 'Cuneros':
      return { main: '#7E9CC2', textDark: isDark ? '#9FB5CF' : '#3E5F87', bgLight: isDark ? 'rgba(126, 156, 194, 0.15)' : '#EEF3F9' };
    case 'Cuneros tarde':
      return { main: '#B8977A', textDark: isDark ? '#D5BFA8' : '#7A5634', bgLight: isDark ? 'rgba(184, 151, 122, 0.15)' : '#F8F1EA' };
    case 'Tarde 4 a 8':
      return { main: '#D08F6E', textDark: isDark ? '#E3B59B' : '#9A5432', bgLight: isDark ? 'rgba(208, 143, 110, 0.15)' : '#FBF0EA' };
    case 'Tarde 9 a 12':
      return { main: '#8FA57E', textDark: isDark ? '#B7C9A8' : '#55703F', bgLight: isDark ? 'rgba(143, 165, 126, 0.15)' : '#F0F5EC' };
    case 'Coritos':
      return { main: '#B98BA3', textDark: isDark ? '#D9B8C9' : '#7A4766', bgLight: isDark ? 'rgba(185, 139, 163, 0.15)' : '#F8EFF4' };
    case 'Clases de niños':
      return { main: '#5FA8A0', textDark: isDark ? '#5FA8A0' : '#2F6E5E', bgLight: isDark ? 'rgba(95, 168, 160, 0.15)' : '#EAF3F0' };
    case 'Predicaciones':
      return { main: '#7EA0D8', textDark: isDark ? '#9FBCE8' : '#2C4A73', bgLight: isDark ? 'rgba(126, 160, 216, 0.18)' : '#EDF2FA' };
    case 'Anexo':
      return { main: '#E39A5E', textDark: isDark ? '#F4B27C' : '#8A4512', bgLight: isDark ? 'rgba(244, 178, 124, 0.15)' : '#FDF1E7' };
    case 'Anuncios':
      return { main: '#E0935A', textDark: isDark ? '#E0935A' : '#8A4F1E', bgLight: isDark ? 'rgba(224, 147, 90, 0.15)' : '#FBEEDD' };
    case 'Petición':
      return { main: '#9B8AC4', textDark: isDark ? '#9B8AC4' : '#5B4A8A', bgLight: isDark ? 'rgba(155, 138, 196, 0.15)' : '#F1EDFA' };
    case 'Calendario':
      return { main: '#C97A7A', textDark: isDark ? '#C97A7A' : '#A34A4A', bgLight: isDark ? 'rgba(201, 122, 122, 0.15)' : '#FDEFEF' };
    default:
      return { main: '#4A5568', textDark: isDark ? '#A0AEC0' : '#4A5568', bgLight: isDark ? '#3B424D' : '#FFFFFF' };
  }
};

// Calcula si una fecha es Clase o Predicación según el día y horario
const mesesEspanol = { enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5, julio: 6, agosto: 7, septiembre: 8, octubre: 9, noviembre: 10, diciembre: 11 };
const parsearMesAnio = (texto) => {
  if (!texto) return null;
  const partes = texto.trim().split(' ');
  const mes = mesesEspanol[partes[0].toLowerCase()];
  const anio = parseInt(partes[1]);
  if (mes === undefined || isNaN(anio)) return null;
  return new Date(anio, mes, 1);
};

// Clases de niños: cada columna del CSV representa un grupo
const GRUPOS_CLASES = [
  { columna: 'grupo_cuneros', grupo: 'Cuneros', horario: 'mañana' },
  { columna: 'grupo_4_6', alias: 'grupo_3_6', grupo: 'Niños', horario: 'mañana' },
  { columna: 'grupo_7_9', grupo: 'Pre adolescentes', horario: 'mañana' },
  { columna: 'grupo_10_12', alias: 'grupo_10_13', grupo: 'Adolescentes', horario: 'mañana' },
  { columna: 'grupo_cuneros_tarde', grupo: 'Cuneros tarde', horario: 'tarde' },
  { columna: 'grupo_4_8', grupo: 'Tarde 4 a 8', horario: 'tarde' },
  { columna: 'grupo_9_12', grupo: 'Tarde 9 a 12', horario: 'tarde' },
];
// Cómo funciona cada grupo: con temario propio, solo cuidado (cuneros) o repaso de un grupo de la mañana
const GRUPOS_INFO = {
  'Cuneros': { turno: 'Mañana', edades: '0 a 3 años', icono: 'heart', cuidado: true },
  'Niños': { turno: 'Mañana', edades: '4 a 6 años', icono: 'smile', temario: true },
  'Pre adolescentes': { turno: 'Mañana', edades: '7 a 9 años', icono: 'users', temario: true },
  'Adolescentes': { turno: 'Mañana', edades: '10 a 12 años', icono: 'book', temario: true },
  'Cuneros tarde': { turno: 'Tarde', edades: '0 a 3 años', icono: 'moon', cuidado: true },
  'Tarde 4 a 8': { turno: 'Tarde', edades: '4 a 8 años', icono: 'sun', repasoDe: 'Niños' },
  'Tarde 9 a 12': { turno: 'Tarde', edades: '9 a 12 años', icono: 'sunset', repasoDe: 'Adolescentes' },
};
const ORDEN_GRUPOS = Object.keys(GRUPOS_INFO);
// A dónde lleva un grupo: al temario si tiene, o a sus domingos (cuneros y tarde)
const destinoDeGrupo = (grupo, extra = {}) => (GRUPOS_INFO[grupo] && !GRUPOS_INFO[grupo].temario ? { pantalla: 'Domingos', params: { grupo } } : { pantalla: 'Temas', params: { grupo, ...extra } });
// Grupos de la tarde: la clase de la mañana de un domingo (según el tema de ese mes)
const claseDeLaMananaDel = async (grupoFuente, fecha) => {
  const d = new Date(fecha + 'T00:00:00');
  const numero = domingosDelMes(d.getFullYear(), d.getMonth()).indexOf(fecha) + 1;
  if (numero < 1) return null;
  const { data: temas } = await supabase.from('temas_mensuales').select('*').ilike('mes_anio', `${NOMBRES_MESES[d.getMonth()]} ${d.getFullYear()}`).limit(1);
  const tema = temas && temas[0];
  if (!tema) return null;
  const { data: clases } = await supabase.from('clases_detalle').select('*').eq('tema_id', tema.id).eq('rango_edad', grupoFuente).eq('numero_clase', numero).limit(1);
  return clases && clases[0] ? { clase: clases[0], tema } : null;
};
// Repaso de la tarde: la clase del domingo anterior y la de ese mismo domingo
const clasesDeRepaso = async (grupoFuente, fecha) => {
  const d = new Date(fecha + 'T00:00:00');
  d.setDate(d.getDate() - 7);
  const [anterior, actual] = await Promise.all([claseDeLaMananaDel(grupoFuente, fechaISO(d)), claseDeLaMananaDel(grupoFuente, fecha)]);
  return { anterior, actual };
};
const NOMBRES_MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const fechaISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const domingosDelMes = (anio, mes) => {
  const fechas = [];
  const d = new Date(anio, mes, 1);
  while (d.getMonth() === mes) {
    if (d.getDay() === 0) fechas.push(fechaISO(d));
    d.setDate(d.getDate() + 1);
  }
  return fechas;
};
// Usuario para entrar a la app: sin acentos, la ñ se vuelve n, sin espacios y en minúsculas.
// Supabase no acepta ñ ni acentos en el correo interno (usuario@indus.app).
const usuarioSeguro = (texto) =>
  (texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
// Al volver a subir un rol: compara lo cargado con lo nuevo para saber qué se agrega, qué se quita y qué cambia.
// Lo que no cambia se queda igual (conserva confirmaciones y quién cubre a quién).
const titularDe = (r) => (r.usuario_original || r.nombre_usuario || '').toLowerCase();
// Nombre de quien tiene una fecha del rol: el hermano o un invitado (que no tiene cuenta)
const nombreEnRol = (r, mapa = {}) => {
  if (r.nombre_usuario) return ponerMayusculas(mapa[r.nombre_usuario.toLowerCase()] || r.nombre_usuario);
  if (!r.invitado || r.invitado === 'Invitado') return 'Invitado';
  return `${ponerMayusculas(r.invitado)} (invitado)`;
};
// Hora para comparar: "18:00", "6:00 pm" y "6:00:00 p. m." cuentan como la misma
const horaClave = (h) => {
  const m = (h || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(?:([ap])\.?\s*m\.?)?$/);
  if (!m) return (h || '').toLowerCase().trim();
  let hora = parseInt(m[1], 10) % 12;
  if (m[3] === 'p' || (!m[3] && parseInt(m[1], 10) >= 12)) hora += 12;
  return `${String(hora).padStart(2, '0')}:${m[2]}`;
};
const compararRol = (actuales, nuevas, claveDe, campos) => {
  const porClave = new Map(actuales.map((r) => [claveDe(r), r]));
  const vistas = new Set();
  const agregar = [];
  const actualizar = [];
  nuevas.forEach((n) => {
    const k = claveDe(n);
    if (vistas.has(k)) return;
    vistas.add(k);
    const a = porClave.get(k);
    if (!a) return agregar.push(n);
    const cambios = {};
    campos.forEach((c) => {
      if ((a[c] || null) !== (n[c] || null)) cambios[c] = n[c] || null;
    });
    if (Object.keys(cambios).length > 0) actualizar.push({ id: a.id, cambios, antes: a, despues: n });
  });
  return { agregar, quitar: actuales.filter((a) => !vistas.has(claveDe(a))), actualizar };
};
// Trae todas las filas de una consulta, de 1000 en 1000 (Supabase no regresa más de 1000 por vez)
const traerTodo = async (armarConsulta) => {
  const filas = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await armarConsulta().range(i, i + 999);
    if (error) throw error;
    filas.push(...(data || []));
    if (!data || data.length < 1000) return filas;
  }
};
// Avisa por notificación a quienes les cambió algo del rol (clases o predicaciones)
const avisarRolActualizado = (usuarios, tipo, subida = false) => {
  const lista = [...new Set((usuarios || []).filter(Boolean).map((u) => u.toLowerCase()))];
  if (lista.length === 0 && !subida) return;
  supabase.functions.invoke('recordatorios', { body: { accion: 'rol-actualizado', tipo, usuarios: lista, subida } }).catch((e) => console.error('No se pudo avisar del cambio de rol:', e));
};
// Borra por partes (para no mandar listas enormes de una vez)
const borrarPorIds = async (tabla, ids) => {
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await supabase
      .from(tabla)
      .delete()
      .in('id', ids.slice(i, i + 200));
    if (error) throw error;
  }
};
const normalizarUsuario = usuarioSeguro;

const normalizarEncabezado = (texto) =>
  (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const parsearHorarioMinutos = (horario) => {
  const match = (horario || '').match(/(\d+):(\d+)\s*(am|pm)/i);
  if (!match) return 0;
  let horas = parseInt(match[1]);
  const minutos = parseInt(match[2]);
  const esPM = match[3].toLowerCase() === 'pm';
  if (esPM && horas !== 12) horas += 12;
  if (!esPM && horas === 12) horas = 0;
  return horas * 60 + minutos;
};

const calcularTipo = (fechaTexto, horario) => {
  const dia = new Date(fechaTexto + 'T00:00:00').getDay(); // 0 = domingo, 2 = martes, 4 = jueves
  if (dia === 0) {
    return (horario || '').includes('10') ? 'Clase' : 'Predicación';
  }
  return 'Clase';
};

const Stack = createNativeStackNavigator();

// Columnas según el ancho de pantalla: 1 en celular, 2 en tablet, 3 en PC
const useColumnas = () => {
  const { width } = useWindowDimensions();
  return width >= 1100 ? 3 : width >= 768 ? 2 : 1;
};

// Mapea cada pantalla a una URL propia para que el navegador registre un paso de historial
// por cada pantalla. Sin esto, el gesto/botón de regresar del navegador no tiene nada que
// "deshacer" dentro de la app y termina saliéndose de ella por completo.
const linking = {
  prefixes: [],
  config: {
    screens: {
      Login: 'login',
      MenuPrincipal: 'inicio',
      Notificaciones: 'notificaciones',
      Grupos: 'grupos',
      VistaAdmin: 'vista-admin',
      MiRol: 'mi-rol',
      Roles: 'roles',
      Cena: 'cena',
      Temas: 'temas',
      Clases: 'clases',
      ClaseDetalle: 'clase-detalle',
      Domingos: 'domingos',
      DomingoDetalle: 'domingo',
      Coritos: 'coritos',
      Tablon: 'tablon',
      Admin: 'admin',
      TodosUsuarios: 'todos-usuarios',
      DetalleUsuario: 'detalle-usuario',
      ResumenAsistencia: 'resumen-asistencia',
      ResumenCena: 'resumen-cena',
      ResumenClases: 'resumen-clases',
            ResumenPredicaciones: 'resumen-predicaciones',
            ResumenAnexo: 'resumen-anexo',
            ResumenBautismos: 'resumen-bautismos',
      ResumenPeticiones: 'resumen-peticiones',
      ResumenJovenes: 'resumen-jovenes',
      RolAnexo: 'anexo',
      Calendario: 'calendario',
      Peticiones: 'peticiones',
    },
  },
};

// ==========================================
// COMPONENTES MODALES
// ==========================================
const AlertaPersonalizada = ({ visible, titulo, mensaje, textoConfirmar, textoCancelar, onConfirmar, onCancelar, isDark, themeColor }) => {
  const colors = getColors(isDark);
  const btnColor = themeColor || '#EFBC68';

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
          <Text style={[styles.modalTitle, { color: colors.textMain }]}>{titulo}</Text>
          <Text style={[styles.modalMessage, { color: colors.textSub }]}>{mensaje}</Text>
          <View style={styles.modalButtons}>
            {onCancelar && (
              <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: colors.cardBorder }]} onPress={onCancelar}>
                <Text style={[styles.modalCancelText, { color: colors.textSub }]}>{textoCancelar || 'Cancelar'}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.modalConfirmBtn, { backgroundColor: btnColor }]} onPress={onConfirmar}>
              <Text style={styles.modalConfirmText}>{textoConfirmar || 'Aceptar'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Interruptor con el estilo de la app: cápsula del color del área y bolita blanca
const Interruptor = ({ value, onValueChange, disabled, color, isDark }) => {
  const colors = getColors(isDark);
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [value]);
  const encendido = color || '#E8C57A';
  const x = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 23] });
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled}
      onPress={() => onValueChange && onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: !!value, disabled: !!disabled }}
      style={{ width: 48, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: value ? encendido : colors.cardBorder, backgroundColor: value ? encendido : 'transparent', justifyContent: 'center', opacity: disabled ? 0.45 : 1 }}
    >
      <Animated.View style={{ position: 'absolute', left: x, width: 20, height: 20, borderRadius: 10, backgroundColor: value ? '#FFFFFF' : colors.cardBorder, shadowColor: '#000', shadowOpacity: value ? 0.15 : 0, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } }} />
    </TouchableOpacity>
  );
};

// Áreas que puede tener un encargado
const AREAS_ENCARGADO = [
  { clave: 'ninos', texto: 'Clases de niños', categoria: 'Clases de niños', cargo: 'Encargado de clases de niños' },
  { clave: 'anexo', texto: 'Anexo', categoria: 'Anexo', cargo: 'Encargado del anexo' },
  { clave: 'peticiones', texto: 'Peticiones', categoria: 'Petición', cargo: 'Encargado de peticiones' },
  { clave: 'jovenes', texto: 'Jóvenes', categoria: 'Jóvenes', cargo: 'Encargado de jóvenes' },
];

// Acceso y elegibilidad de un hermano (alta y edición)
// elegibles: [[texto, categoria del color, valor, al cambiar], ...]
const OpcionesAcceso = ({ isDark, esAdmin, onEsAdmin, adminBloqueado, encargado, onEncargado, elegibles }) => {
  const colors = getColors(isDark);
  const pal = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const fila = (texto, valor, onCambiar, color, nota, bloqueado) => (
    <View key={texto} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={[styles.label, { color: colors.textSub, marginBottom: 0 }]}>{texto}</Text>
        {nota ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>{nota}</Text> : null}
      </View>
      <Interruptor value={valor} onValueChange={onCambiar} color={color} disabled={bloqueado} isDark={isDark} />
    </View>
  );
  const lista = encargado || [];
  return (
    <View>
      {fila('Administrador general', esAdmin, onEsAdmin, pal['Anuncios'].fondo, adminBloqueado ? 'No puedes quitarte a ti mismo' : null, adminBloqueado)}
      <Text style={[styles.label, { color: colors.textSub, marginTop: 16, marginBottom: 0 }]}>Encargado de</Text>
      {esAdmin ? (
        <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 4 }}>El administrador general ya tiene acceso a todo.</Text>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {AREAS_ENCARGADO.map((a) => {
              const p = pal[a.categoria];
              const activo = lista.includes(a.clave);
              return (
                <TouchableOpacity key={a.clave} onPress={() => onEncargado(activo ? lista.filter((x) => x !== a.clave) : [...lista, a.clave])} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1.5, borderColor: activo ? p.fondo : colors.cardBorder, backgroundColor: activo ? p.fondo : 'transparent' }}>
                  <Feather name={activo ? 'check' : 'plus'} size={14} color={activo ? p.texto : colors.textSub} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: activo ? p.texto : colors.textSub }}>{a.texto}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 6 }}>Solo ve y cambia lo de su área, y recibe sus avisos.</Text>
        </>
      )}
      <View style={{ height: 1, backgroundColor: colors.cardBorder, marginTop: 16, marginBottom: 2 }} />
      {elegibles.map(([texto, categoria, valor, onCambiar]) => fila(texto, valor, onCambiar, pal[categoria].fondo))}
    </View>
  );
};

const ModalEdicion = ({ visible, maestro, onGuardar, onCancelar, isDark }) => {
  const [nuevoTelefono, setNuevoTelefono] = useState('');
  const [nuevoNombreCompleto, setNuevoNombreCompleto] = useState('');
  const [nuevoElegibleClases, setNuevoElegibleClases] = useState(false);
  const [nuevoElegiblePredicaciones, setNuevoElegiblePredicaciones] = useState(false);
  const [nuevoPresidir, setNuevoPresidir] = useState(false);
  const [nuevoMesa, setNuevoMesa] = useState(false);
    const [nuevoEsAdmin, setNuevoEsAdmin] = useState(false);
  const [nuevoEncargado, setNuevoEncargado] = useState([]);
  const [nuevoAnexo, setNuevoAnexo] = useState(false);
  const esYoMismo = !!maestro && maestro.nombre_usuario === usuarioActivoGlobal;
  const colors = getColors(isDark);

  useEffect(() => {
    if (maestro) {
      setNuevoTelefono(maestro.telefono || '');
      setNuevoNombreCompleto(maestro.nombre_completo || '');
      setNuevoElegibleClases(!!maestro.elegible_clases_ninos);
      setNuevoElegiblePredicaciones(!!maestro.elegible_predicaciones);
      setNuevoPresidir(!!maestro.elegible_presidir);
      setNuevoMesa(!!maestro.elegible_mesa);
            setNuevoEsAdmin(maestro.rol === 'administrador');
      setNuevoEncargado(maestro.encargado || []);
      setNuevoAnexo(!!maestro.elegible_anexo);
    }
  }, [maestro]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { backgroundColor: colors.background, maxHeight: '92%' }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={[styles.modalTitle, { color: colors.textMain }]}>Editar Maestro</Text>
          <Text style={[styles.modalMessage, { color: colors.textSub }]}>{maestro?.nombre_usuario}</Text>

          <Text style={[styles.label, { color: colors.textSub, marginTop: 12 }]}>Nombre para mostrar</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} value={nuevoNombreCompleto} onChangeText={setNuevoNombreCompleto} placeholder="Ej. Jafet Najera" placeholderTextColor={colors.textSub} />

          <Text style={[styles.label, { color: colors.textSub, marginTop: 12 }]}>Número celular</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} value={nuevoTelefono} onChangeText={(texto) => setNuevoTelefono(texto.replace(/[^0-9]/g, ''))} placeholder="Ej. 8123456789" placeholderTextColor={colors.textSub} keyboardType="numeric" />

                    <OpcionesAcceso
            isDark={isDark}
            esAdmin={nuevoEsAdmin}
            onEsAdmin={setNuevoEsAdmin}
            adminBloqueado={esYoMismo}
            encargado={nuevoEncargado}
            onEncargado={setNuevoEncargado}
            elegibles={[
              ['Elegible: Clases de niños', 'Clases de niños', nuevoElegibleClases, setNuevoElegibleClases],
              ['Elegible: Predicaciones y Clases', 'Predicaciones', nuevoElegiblePredicaciones, setNuevoElegiblePredicaciones],
              ['Elegible: Clases en el anexo', 'Anexo', nuevoAnexo, setNuevoAnexo],
              ['Cena del Señor: presidir', 'Cena', nuevoPresidir, setNuevoPresidir],
              ['Cena del Señor: servir la mesa', 'Cena', nuevoMesa, setNuevoMesa],
            ]}
          />

          <View style={[styles.modalButtons, { marginTop: 20 }]}>
            <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: colors.cardBorder }]} onPress={onCancelar}>
              <Text style={[styles.modalCancelText, { color: colors.textSub }]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalConfirmBtn, { backgroundColor: '#EFBC68' }]}
              onPress={() => {
                onGuardar({ telefono: nuevoTelefono, nombre_completo: nuevoNombreCompleto, elegible_clases_ninos: nuevoElegibleClases, elegible_predicaciones: nuevoElegiblePredicaciones, elegible_presidir: nuevoPresidir, elegible_mesa: nuevoMesa, elegible_anexo: nuevoAnexo, encargado: nuevoEsAdmin ? [] : nuevoEncargado, rol: nuevoEsAdmin ? 'administrador' : 'maestro', equipo: nuevoEsAdmin ? 'Administradores' : maestro.equipo === 'Administradores' ? 'Sin equipo' : maestro.equipo });
              }}
            >
                            <Text style={styles.modalConfirmText}>Guardar</Text>
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ---- AVISOS PUSH estado de este dispositivo y cómo activarlos ----
// Devuelve: 'activo' | 'pendiente' | 'bloqueado' | 'instalar' | 'no-soportado'
// OneSignal: se inicia una sola vez y todo lo demás (login, logout, permisos) espera a que termine de iniciar
let promesaOneSignal = null;
let colaOneSignal = Promise.resolve();
const iniciarOneSignal = () => {
  if (!promesaOneSignal) {
    promesaOneSignal = OneSignal.init({ appId: 'a598b3d5-0064-4124-bf93-2543c79a9922' }).catch((e) => {
      console.error('OneSignal no se pudo inicializar:', e);
    });
  }
  return promesaOneSignal;
};
const vincularOneSignal = (usuario) => {
  if (!usuario) return colaOneSignal;
  colaOneSignal = colaOneSignal.then(async () => {
    try {
      await iniciarOneSignal();
      await OneSignal.login(usuario);
    } catch (e) {
      console.error('OneSignal.login falló:', e);
    }
  });
  return colaOneSignal;
};
const cerrarOneSignal = () => {
  colaOneSignal = colaOneSignal.then(async () => {
    try {
      await iniciarOneSignal();
      await OneSignal.logout();
    } catch (e) {
      console.error('OneSignal.logout falló:', e);
    }
  });
  return colaOneSignal;
};

const estadoAvisos = () => {
  try {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') return 'no-soportado';
    const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const instalada = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (esIOS && !instalada) return 'instalar';
    if (typeof Notification === 'undefined') return 'no-soportado';
    if (Notification.permission === 'denied') return 'bloqueado';
    if (Notification.permission === 'granted') {
      let suscrito = false;
      try {
        suscrito = OneSignal.User.PushSubscription.optedIn === true;
      } catch (e) {}
      return suscrito ? 'activo' : 'pendiente';
    }
    return 'pendiente';
  } catch (e) {
    return 'no-soportado';
  }
};

// Pide el permiso (debe llamarse desde un toque de la persona) y vincula este dispositivo con su usuario
const activarAvisos = async () => {
  try {
    await iniciarOneSignal();
    await OneSignal.Notifications.requestPermission();
    if (OneSignal.User.PushSubscription.optedIn !== true) await OneSignal.User.PushSubscription.optIn();
    if (usuarioActivoGlobal) await vincularOneSignal(usuarioActivoGlobal);
  } catch (e) {
    console.error('No se pudieron activar los avisos:', e);
  }
  return estadoAvisos();
};

// Panel de Ajustes: se desliza desde la izquierda y cubre solo una parte de la pantalla
const PanelAjustes = ({ visible, onCerrar, isDark, toggleTheme, onCerrarSesion, onAdmin, onAyuda }) => {
  const colors = getColors(isDark);
    const anim = useRef(new Animated.Value(0)).current;
  // En horizontal el panel no cabe: se limita al alto de la pantalla y se desliza por dentro
  const { height: altoPantalla } = useWindowDimensions();
  const arribaPanel = Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 16 : 48;
    const [nombreVisible, setNombreVisible] = useState(usuarioActivoGlobal || '');
  const [encargos, setEncargos] = useState(encargadoGlobal || []);
  const [apagados, setApagados] = useState(avisosApagadosGlobal || []);
  const [avisosAdminAbiertos, setAvisosAdminAbiertos] = useState(false);
  const [verPasosAvisos, setVerPasosAvisos] = useState(false);
  const [avisos, setAvisos] = useState(estadoAvisos());
  const [prueba, setPrueba] = useState(null); // null, 'enviando', 'enviada' o 'error'
  const [telegram, setTelegram] = useState(null); // null (cargando), 'no', 'abriendo', 'esperando' o 'vinculado'
  const revisarTelegram = async () => {
    const { data } = await supabase.from('telegram_vinculos').select('chat_id').maybeSingle();
    setTelegram(data && data.chat_id ? 'vinculado' : 'no');
  };
  // Abre el bot de Telegram con un código para que la app sepa quién es
  const vincularTelegram = async () => {
    // La ventana se abre en el mismo toque (si se abre después, el navegador la bloquea)
    const ventana = Platform.OS === 'web' ? window.open('', '_blank') : null;
    setTelegram('abriendo');
    const { data, error } = await supabase.functions.invoke('telegram', { body: { accion: 'codigo' } });
    if (error || !data || !data.enlace) {
      if (ventana) ventana.close();
      setTelegram('no');
      return;
    }
    if (ventana) ventana.location.href = data.enlace;
    else Linking.openURL(data.enlace);
    setTelegram('esperando');
  };
  const quitarTelegram = async () => {
    await supabase.from('telegram_vinculos').delete().not('user_id', 'is', null);
    setTelegram('no');
  };
  // Manda un aviso de prueba solo a quien lo pide
  const probarAvisos = async () => {
    if (prueba === 'enviando') return;
    setPrueba('enviando');
    try {
      const { data, error } = await supabase.functions.invoke('recordatorios', { body: { accion: 'prueba' } });
      setPrueba(error || !data || !data.ok ? 'error' : 'enviada');
    } catch (e) {
      setPrueba('error');
    }
  };

  useEffect(() => {
    Animated.timing(anim, { toValue: visible ? 1 : 0, duration: 220, useNativeDriver: false }).start();
    if (visible) {
      setAvisos(estadoAvisos());
      setPrueba(null);
      revisarTelegram();
    }
    if (!visible) return;
    if (usuarioActivoGlobal) {
      setNombreVisible(usuarioActivoGlobal);
      cargarMapaNombres().then((mapa) => {
        const n = mapa[usuarioActivoGlobal.toLowerCase()];
        if (n) setNombreVisible(ponerMayusculas(n));
      });
      return;
    }
    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) return;
                const { data } = await supabase.from('maestros').select('*').eq('user_id', session.user.id).single();
        if (data) {
          usuarioActivoGlobal = data.nombre_usuario;
          guardarAccesoGlobal(data);
          setNombreVisible(data.nombre_usuario);
          setEncargos(encargadoGlobal);
          setApagados(avisosApagadosGlobal);
        }
      } catch (e) {
        console.error('No se pudo leer el usuario:', e);
      }
    })();
  }, [visible]);

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [-300, 0] });
  const overlayOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4] });

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 999, overflow: 'hidden' }]} pointerEvents={visible ? 'auto' : 'none'}>
      <TouchableOpacity activeOpacity={1} onPress={onCerrar} style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', opacity: overlayOpacity }]} />
      </TouchableOpacity>
      <Animated.View style={{ position: 'absolute', top: arribaPanel, maxHeight: altoPantalla - arribaPanel - 16, left: 0, width: '72%', maxWidth: 300, backgroundColor: colors.background, borderTopRightRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden', transform: [{ translateX }] }}>
        <ScrollView contentContainerStyle={{ paddingTop: 26, paddingBottom: 12, paddingHorizontal: 20 }} showsVerticalScrollIndicator={false}>
                <Text style={{ color: colors.textMain, fontSize: 20, fontWeight: '700', marginBottom: rolUsuarioActivoGlobal !== 'administrador' && encargos.length > 0 ? 4 : 18 }}>Hola, {nombreVisible}</Text>
        {rolUsuarioActivoGlobal !== 'administrador' && encargos.length > 0 ? (
          <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 18 }}>
            {AREAS_ENCARGADO.filter((a) => encargos.includes(a.clave))
              .map((a) => a.cargo)
              .join(' · ')}
          </Text>
        ) : null}
        <Text style={[styles.titleMini, { color: colors.textSub, marginBottom: 14 }]}>Ajustes</Text>
        <TouchableOpacity
          onPress={() => {
            onCerrar();
            toggleTheme();
          }}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
        >
          <Feather name={isDark ? 'sun' : 'moon'} size={20} color={colors.textSub} />
          <Text style={{ marginLeft: 14, fontSize: 15, color: colors.textMain }}>{isDark ? 'Modo claro' : 'Modo oscuro'}</Text>
        </TouchableOpacity>
        {avisos !== 'no-soportado' && (
          <TouchableOpacity
            activeOpacity={avisos === 'pendiente' || avisos === 'bloqueado' ? 0.6 : 1}
            onPress={async () => {
              if (avisos !== 'pendiente' && avisos !== 'bloqueado') return;
              const nuevo = await activarAvisos();
              setAvisos(nuevo);
              if (nuevo === 'bloqueado') setVerPasosAvisos(true);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
          >
            <Feather name={avisos === 'activo' ? 'bell' : 'bell-off'} size={20} color={avisos === 'pendiente' ? colors.textMain : colors.textSub} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text style={{ fontSize: 15, color: colors.textMain }}>{avisos === 'activo' ? 'Avisos activados' : avisos === 'pendiente' ? 'Activar avisos' : avisos === 'bloqueado' ? 'Avisos bloqueados' : 'Instala la app para recibir avisos'}</Text>
              {avisos === 'bloqueado' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>Toca para intentar activarlos</Text>}
              {avisos === 'instalar' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>Agrégala a tu pantalla de inicio</Text>}
              {avisos === 'activo' && prueba === 'enviada' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 4 }}>Enviada. ¿No te llegó? Revisa Ayuda.</Text>}
              {avisos === 'activo' && prueba === 'error' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 4 }}>No se pudo enviar. Revisa tu conexión e intenta de nuevo.</Text>}
            </View>
            {avisos === 'activo' && (
              <TouchableOpacity onPress={probarAvisos} accessibilityLabel="Probar avisos" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 8, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: prueba === 'enviada' ? colors.cardBg : 'transparent' }}>
                {prueba === 'enviando' ? <ActivityIndicator size="small" color={colors.textSub} /> : prueba === 'enviada' ? <Feather name="check" size={13} color={colors.textMain} /> : null}
                {prueba === 'enviada' ? null : <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMain }}>Probar</Text>}
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        )}
        {Platform.OS === 'web' && telegram !== null && (
          <TouchableOpacity activeOpacity={telegram === 'vinculado' ? 1 : 0.6} onPress={() => (telegram === 'no' || telegram === 'esperando' ? vincularTelegram() : null)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
            <Feather name="send" size={20} color={telegram === 'vinculado' ? colors.textSub : colors.textMain} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text style={{ fontSize: 15, color: colors.textMain }}>{telegram === 'vinculado' ? 'Telegram vinculado' : 'Avisos por Telegram'}</Text>
              {telegram === 'no' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>Si no te llegan las notificaciones</Text>}
              {telegram === 'abriendo' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>Abriendo Telegram…</Text>}
              {telegram === 'esperando' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>En Telegram toca «Iniciar». ¿No se abrió? Toca aquí otra vez.</Text>}
              {telegram === 'vinculado' && <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>Los avisos también te llegan por Telegram</Text>}
            </View>
            {telegram === 'vinculado' && (
              <TouchableOpacity onPress={quitarTelegram} accessibilityLabel="Quitar Telegram" style={{ marginLeft: 8, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMain }}>Quitar</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        )}
                {rolUsuarioActivoGlobal === 'administrador' && (
          <View style={{ paddingTop: 6, paddingBottom: 4 }}>
            <TouchableOpacity onPress={() => setAvisosAdminAbiertos(!avisosAdminAbiertos)} accessibilityLabel="Avisos como administrador" style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.4, color: colors.textSub }}>Avisos como administrador</Text>
                <Text style={{ fontSize: 11.5, color: colors.textSub, marginTop: 2 }}>{AREAS_AVISO_ADMIN.filter(([area]) => !apagados.includes(area)).length} de {AREAS_AVISO_ADMIN.length} encendidos</Text>
              </View>
              <Feather name={avisosAdminAbiertos ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSub} />
            </TouchableOpacity>
            {avisosAdminAbiertos ? <Text style={{ fontSize: 11.5, color: colors.textSub, marginTop: 2, marginBottom: 4 }}>Tus avisos personales siempre te llegan</Text> : null}
            {(avisosAdminAbiertos ? AREAS_AVISO_ADMIN : []).map(([area, texto, categoria]) => (
              <View key={area} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria].fondo, marginLeft: 5, marginRight: 12 }} />
                <Text style={{ flex: 1, fontSize: 14.5, color: colors.textMain }}>{texto}</Text>
                <Interruptor
                  value={!apagados.includes(area)}
                  color={PALETA_MENU[isDark ? 'oscuro' : 'claro']['Anuncios'].fondo}
                  isDark={isDark}
                  onValueChange={async (encender) => {
                    const nuevos = encender ? apagados.filter((x) => x !== area) : [...apagados, area];
                    setApagados(nuevos);
                    avisosApagadosGlobal = nuevos;
                    const { error } = await supabase.from('maestros').update({ avisos_apagados: nuevos }).ilike('nombre_usuario', usuarioActivoGlobal);
                    if (error) {
                      setApagados(apagados);
                      avisosApagadosGlobal = apagados;
                    }
                  }}
                />
              </View>
            ))}
          </View>
        )}
        {onAyuda && (
          <TouchableOpacity
            onPress={() => {
              onCerrar();
              onAyuda();
            }}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
          >
            <Feather name="help-circle" size={20} color={colors.textSub} />
            <Text style={{ marginLeft: 14, fontSize: 15, color: colors.textMain }}>Ayuda</Text>
          </TouchableOpacity>
        )}
                {puedeAdministrar() && onAdmin && (
          <TouchableOpacity
            onPress={() => {
              onCerrar();
              onAdmin();
            }}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
          >
            <Feather name="settings" size={20} color={colors.textSub} />
            <Text style={{ marginLeft: 14, fontSize: 15, color: colors.textMain }}>Administración</Text>
          </TouchableOpacity>
        )}
        <View style={{ height: 1, backgroundColor: colors.cardBorder, marginVertical: 6 }} />
        <TouchableOpacity
          onPress={() => {
            onCerrar();
            onCerrarSesion();
          }}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
        >
          <Feather name="log-out" size={20} color={colors.textSub} />
                    <Text style={{ marginLeft: 14, fontSize: 15, color: colors.textMain }}>Cerrar sesión</Text>
        </TouchableOpacity>
        </ScrollView>
      </Animated.View>
      <ModalActivarAvisos visible={verPasosAvisos} onCerrar={() => setVerPasosAvisos(false)} isDark={isDark} />
    </View>
  );
};

// Área de un aviso según su clave, para ponerle su etiqueta de color
const ETIQUETA_AREA = { Anexo: 'ANEXO', Predicaciones: 'PREDICACIÓN', 'Clases de niños': 'CLASES DE NIÑOS', Cena: 'CENA DEL SEÑOR', 'Petición': 'PETICIONES' };
const areaDeAviso = (clave, solPorId, ofPorId) => {
  const [tipo, id] = String(clave).split(':');
  if (tipo.startsWith('cena')) return 'Cena';
  if (tipo.startsWith('pet')) return 'Petición';
  if (tipo.startsWith('anx')) return 'Anexo';
  if (tipo.startsWith('rec-rol') || (tipo === 'rec-mes' && String(clave).endsWith(':rol'))) return 'Predicaciones';
  if (tipo.startsWith('rec')) return 'Clases de niños';
  const s = tipo.includes('oferta') ? solPorId[(ofPorId[id] || {}).solicitud_id] : solPorId[id];
  if (!s) return null;
  return s.grupo_clase === 'Predicaciones' ? 'Predicaciones' : s.grupo_clase === 'Anexo' ? 'Anexo' : 'Clases de niños';
};

// Panel de avisos: sale por la derecha, igual que el de ajustes, y mide lo que su contenido (con límite)
const PanelNotificaciones = ({ visible, onCerrar, onNavegar, onRevisadas, isDark }) => {
  const colors = getColors(isDark);
  const anim = useRef(new Animated.Value(0)).current;
  const [avisos, setAvisos] = useState([]);
  const [vistasPrevias, setVistasPrevias] = useState([]);
  const [cargando, setCargando] = useState(true);
  useEffect(() => {
    Animated.timing(anim, { toValue: visible ? 1 : 0, duration: 220, useNativeDriver: false }).start();
    if (!visible) return;
    (async () => {
      setCargando(true);
      const { items, vistas } = await obtenerNotificaciones();
      setVistasPrevias(vistas);
      await marcarNotificacionesVistas(items);
      const nuevas = items.filter((n) => n.accion || n.abierta || !vistas.includes(n.clave));
      const yaVistas = items.filter((n) => !n.accion && !n.abierta && vistas.includes(n.clave));
      setAvisos([...nuevas, ...yaVistas]);
      setCargando(false);
      if (onRevisadas) onRevisadas(items.some((n) => n.accion));
    })();
  }, [visible]);
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [400, 0] });
  const overlayOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4] });
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 999, overflow: 'hidden' }]} pointerEvents={visible ? 'auto' : 'none'}>
      <TouchableOpacity activeOpacity={1} onPress={onCerrar} style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', opacity: overlayOpacity }]} />
      </TouchableOpacity>
      <Animated.View style={{ position: 'absolute', top: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 16 : 48, right: 0, width: '88%', maxWidth: 380, maxHeight: '80%', backgroundColor: colors.background, borderTopLeftRadius: 36, borderBottomLeftRadius: 36, overflow: 'hidden', transform: [{ translateX }], paddingTop: 22, paddingBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10 }}>
          <Text style={{ flex: 1, color: colors.textMain, fontSize: 20, fontWeight: '700' }}>Avisos</Text>
          <TouchableOpacity onPress={onCerrar} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }} accessibilityLabel="Cerrar avisos">
            <Feather name="x" size={22} color={colors.textSub} />
          </TouchableOpacity>
        </View>
        {cargando ? (
          <ActivityIndicator color={colors.textSub} style={{ marginVertical: 24 }} />
        ) : avisos.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20 }}>
            <Feather name="bell-off" size={34} color={colors.textSub} />
            <Text style={{ color: colors.textSub, fontSize: 14, marginTop: 12, textAlign: 'center' }}>No tienes avisos por ahora.</Text>
          </View>
        ) : (
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 6 }}>
            {avisos.map((s) => (
              <TouchableOpacity
                key={s.clave}
                activeOpacity={0.8}
                onPress={() => {
                  onCerrar();
                  onNavegar(s.destino ? s.destino.pantalla : 'Tablon', s.destino ? s.destino.params : {});
                }}
                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderLeftWidth: s.area ? 5 : 1, borderLeftColor: s.area ? PALETA_MENU[isDark ? 'oscuro' : 'claro'][s.area].fondo : colors.cardBorder, borderRadius: 22, paddingVertical: 13, paddingHorizontal: 16, marginBottom: 10, opacity: !s.accion && !s.abierta && vistasPrevias.includes(s.clave) ? 0.5 : 1 }}
              >
                                <View style={{ flex: 1 }}>
                  {s.area ? (
                    <View style={{ alignSelf: 'flex-start', backgroundColor: PALETA_MENU[isDark ? 'oscuro' : 'claro'][s.area].fondo, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 9, marginBottom: 6 }}>
                      <Text style={{ color: PALETA_MENU[isDark ? 'oscuro' : 'claro'][s.area].texto, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 }}>{ETIQUETA_AREA[s.area]}</Text>
                    </View>
                  ) : null}
                  <Text style={{ color: colors.textMain, fontWeight: '700', fontSize: 14 }}>{s.mensaje}</Text>
                  <Text style={{ color: colors.textSub, fontSize: 12.5, marginTop: 2 }}>{s.detalle}</Text>
                  {s.fecha ? <Text style={{ color: colors.textSub, fontSize: 11.5, marginTop: 5, opacity: 0.85 }}>{cuandoAviso(s.fecha)}</Text> : null}
                  {s.cenaTurno ? (
                    <AccionesCena
                      turno={s.cenaTurno}
                      isDark={isDark}
                      onHecho={(r) => {
                        if (r === 'confirmar') {
                          onCerrar();
                          onNavegar('Cena', {});
                        } else setAvisos((prev) => prev.filter((x) => x.clave !== s.clave));
                      }}
                    />
                  ) : null}
                </View>
                <Feather name="chevron-right" size={18} color={colors.textSub} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
};

// ---- AYUDA: preguntas frecuentes (gratis, sin inteligencia artificial) ----
// Para agregar o corregir una duda, edita esta lista. "claves" son palabras extra para que el buscador la encuentre.
const PREGUNTAS_AYUDA = [
  {
    id: 'avisos',
    pregunta: 'No me llegan los avisos',
    respuesta: 'Abre los ajustes (el engrane de arriba a la izquierda) y revisa que diga «Avisos activados».\n\n• Si dice «Avisos activados», toca «Probar»: en unos segundos te debe llegar un aviso de prueba. Si no llega, revisa que tu teléfono permita las notificaciones de la app (o del navegador) y que no esté en modo «No molestar».\n• Si dice «Activar avisos», tócalo y acepta el permiso.\n• Si dice «Avisos bloqueados», actívalos en los ajustes de tu teléfono o navegador.\n• En iPhone los avisos solo llegan si la app está instalada en tu pantalla de inicio.\n• Si tu celular no recibe notificaciones (por ejemplo, algunos Huawei), toca «Avisos por Telegram» en los ajustes: abre Telegram, toca «Iniciar» y los avisos te llegarán ahí.',
    claves: 'notificaciones alertas mensajes push suena llega celular permiso',
  },
  {
    id: 'instalar',
    pregunta: '¿Cómo instalo la app en mi celular?',
    respuesta: '• iPhone: abre la página en Safari, toca el botón Compartir (el cuadrito con flecha hacia arriba) y elige «Agregar a inicio».\n• Android: abre la página en Chrome, toca los tres puntos ⋮ y elige «Instalar app» o «Agregar a la pantalla principal».\n\nDespués ábrela siempre desde el ícono que se creó.',
    claves: 'descargar icono pantalla inicio iphone android safari chrome agregar instalar',
  },
  {
    id: 'spam',
    pregunta: 'Me sale «Posible spam» en un aviso',
    respuesta: 'Es una revisión automática de Chrome en Android, no un problema de la app. Para que no vuelva a salir:\n\n• Toca el aviso y elige «Ver notificación».\n• Luego toca «Permitir siempre» (o «Informar que no es spam»).\n\nSolo se hace una vez en cada celular.',
    claves: 'spam posible sospechoso chrome android aviso notificacion bloqueado advertencia',
  },
  {
    id: 'cena',
    pregunta: '¿Cómo funciona la Cena del Señor?',
    respuesta: 'Cada martes la app invita a 7 hermanos para el domingo: 1 preside y 6 sirven la mesa.\n\n• Te llega el aviso «Confirma tu apoyo para la Cena del Señor». Respóndelo desde los avisos con «Confirmar» o «No puedo».\n• Si confirmas, en «Rol de predicaciones y Cena del Señor» → «Rol de la Cena del Señor» verás tu lugar y el recorrido que te toca.\n• Si no puedes, la app invita a otro hermano.',
    claves: 'cena senor santa cena mesa presidir servir charolas repartir confirmar',
    ir: { pantalla: 'Cena', texto: 'Ver la Cena del Señor' },
  },
  {
    id: 'cuando',
    pregunta: '¿Dónde veo cuándo me toca?',
    respuesta: '• Tus clases están en «Clases de niños», dentro de tu grupo.\n• Tus predicaciones están en «Rol de predicaciones».\n\nAdemás te llegan recordatorios, y todos aparecen en el botón de avisos de arriba a la derecha del inicio.',
    claves: 'fecha toca domingo turno calendario recordatorio clase predicacion',
    ir: { pantalla: 'Notificaciones', texto: 'Ver mis avisos' },
  },
  {
    id: 'apoyoClase',
    pregunta: 'No puedo dar mi clase, ¿cómo pido apoyo?',
    respuesta: 'Entra a «Clases de niños», abre tu grupo y tu clase, y toca «Solicitar apoyo para esta clase».\n\nPuedes pedírselo a alguien en específico o dejar que la tome cualquiera que pueda cubrirte. Cuando alguien acepte, te llegará un aviso.',
    claves: 'faltar falto cubrir sustituto cambio ayuda solicitar no puedo ir',
    ir: { pantalla: 'Grupos', texto: 'Ir a Clases de niños' },
  },
  {
    id: 'apoyoRol',
    pregunta: 'No puedo predicar en mi fecha, ¿qué hago?',
    respuesta: 'Entra a «Rol de predicaciones» y, en tu fecha, toca el botón de las dos flechas para pedir apoyo.\n\nPuedes pedir que solo te cubran o hacer un intercambio de fechas con alguien.',
    claves: 'predicacion cambio intercambio cubrir faltar rol fecha',
    ir: { pantalla: 'MiRol', texto: 'Ir al rol' },
  },
  {
    id: 'cubrir',
    pregunta: '¿Cómo cubro a alguien?',
    respuesta: 'Cuando alguien pide apoyo te llega un aviso. Abre «Solicitudes de apoyo» y toca «Aceptar» en la que puedas cubrir.\n\nSolo ves el botón «Aceptar» en las solicitudes que te corresponden.',
    claves: 'aceptar solicitud ayudar tablon apoyo sustituir',
    ir: { pantalla: 'Tablon', texto: 'Ver solicitudes de apoyo' },
  },
  {
    id: 'confirmar',
    pregunta: '¿Cómo confirmo mi predicación?',
    respuesta: 'Entra a «Rol de predicaciones» y toca la manita 👍 junto a tu fecha. Mientras no confirmes, te seguirán llegando recordatorios.',
    claves: 'confirmar asistencia manita pulgar rol predicacion',
    ir: { pantalla: 'MiRol', texto: 'Ir al rol' },
  },
  {
    id: 'lista',
    pregunta: '¿Cómo tomo lista?',
    respuesta: 'Abre tu clase (o tu domingo, si das Cuneros o un grupo de la tarde) y toca «Tomar lista».\n\nBusca a cada niño por su nombre. Si no aparece, agrégalo ahí mismo.',
    claves: 'asistencia ninos alumnos lista pasar registrar',
    ir: { pantalla: 'Grupos', texto: 'Ir a Clases de niños' },
  },
  {
    id: 'clasePdf',
    pregunta: '¿Cómo descargo o imprimo la clase?',
    respuesta: 'Abre tu clase y, hasta abajo, toca «Clase en PDF».\n\n• En Android o computadora se abre la ventana de imprimir: elige «Guardar como PDF» o tu impresora.\n• En iPhone, cuando diga «Tu PDF está listo», toca «Guardar» y elige «Guardar en Archivos», imprimir o mandarlo por WhatsApp.\n\nLa hoja de actividad y las ilustraciones se descargan con sus propios botones.',
    claves: 'pdf descargar imprimir guardar clase word documento hoja',
    ir: { pantalla: 'Grupos', texto: 'Ir a Clases de niños' },
  },
  {
    id: 'coritos',
    pregunta: '¿Cómo escucho los coritos?',
    respuesta: 'Entra a «Clases de niños» y toca el botón «Coritos». Toca el que quieras escuchar. Si tiene letra, toca «Letra» para verla.\n\nSolo suenan mientras tienes esa pantalla abierta.',
    claves: 'canciones musica cantos audio letra escuchar',
    ir: { pantalla: 'Coritos', texto: 'Ir a Coritos' },
  },
  {
    id: 'clasePasada',
    pregunta: 'No veo una clase que ya pasó',
    respuesta: 'Las clases que ya pasaron se ocultan para que solo veas lo que viene. Si necesitas consultar una anterior, pídesela a tu coordinador o a un administrador.',
    claves: 'desaparecio anterior pasada borrada no aparece clase',
  },
  {
    id: 'pin',
    pregunta: 'Olvidé mi usuario o mi PIN',
    respuesta: 'Pídeselo a un administrador. Él puede verlo y mandártelo por WhatsApp.',
    claves: 'contrasena clave entrar acceso olvide sesion login',
  },
  {
    id: 'tarde',
    pregunta: '¿Qué se hace en los grupos de la tarde?',
    respuesta: '• «Tarde 4 a 8» y «Tarde 9 a 12» repasan la clase de la mañana del domingo anterior y la de ese mismo domingo. No llevan material nuevo.\n• «Cuneros» y «Cuneros tarde» son para cuidar a los bebés.',
    claves: 'tarde repaso cuneros bebes grupo',
  },
  {
    id: 'oscuro',
    pregunta: '¿Cómo cambio a modo oscuro?',
    respuesta: 'Abre los ajustes (el engrane de arriba a la izquierda) y toca «Modo oscuro». Se queda guardado para la próxima vez.',
    claves: 'tema negro claro colores noche',
  },
  {
    id: 'altaUsuario',
    soloAdmin: true,
    pregunta: '¿Cómo doy de alta a un maestro?',
    respuesta: 'Ajustes → Administración → Usuarios → «Dar de alta a un usuario».\n\nDespués, en «Buscar usuarios», puedes compartirle su usuario y PIN por WhatsApp.',
    claves: 'nuevo usuario registrar maestro agregar persona alta',
    ir: { pantalla: 'Admin', params: { seccion: 'usuarios' }, texto: 'Ir a Usuarios' },
  },
  {
    id: 'subirArchivos',
    soloAdmin: true,
    pregunta: '¿Cómo subo el rol o las clases?',
    respuesta: 'Ajustes → Administración, y luego:\n• Predicaciones → «Subir o actualizar rol» (archivo CSV).\n• Clases de niños → «Subir o actualizar rol de clases» (archivo CSV).\n• Clases de niños → «Subir contenido de clases» (Word y PDF).\n\nSi corriges un rol, vuelve a subir el archivo: no hace falta borrar nada. La app solo aplica los cambios y avisa a quienes les cambió algo. El contenido de una clase también se reemplaza solo al subirla otra vez.',
    claves: 'csv archivo subir rol clases cargar excel',
    ir: { pantalla: 'Admin', texto: 'Ir a Administración' },
  },
  {
    id: 'coritoAdmin',
    soloAdmin: true,
    pregunta: '¿Cómo agrego un corito?',
    respuesta: 'Ajustes → Administración → Clases de niños → «Agregar corito». Ahí mismo, en «Editar o borrar coritos», puedes corregirlos.',
    claves: 'subir corito audio cancion mp3 agregar',
    ir: { pantalla: 'Admin', params: { seccion: 'clases' }, texto: 'Ir a Clases de niños' },
  },
];

// Palabras que no ayudan a encontrar una duda
const PALABRAS_VACIAS = ['como', 'que', 'donde', 'cuando', 'para', 'por', 'porque', 'los', 'las', 'una', 'uno', 'del', 'con', 'mis', 'tus', 'hago', 'puedo', 'quiero', 'esta', 'este', 'app', 'hay', 'sus', 'mas'];
const buscarAyuda = (texto, lista) => {
  const palabras = sinAcentos(texto)
    .split(/[^a-z0-9ñ]+/)
    .filter((w) => w.length >= 3 && !PALABRAS_VACIAS.includes(w));
  if (palabras.length === 0) return lista;
  return lista
    .map((p) => {
      const base = sinAcentos(`${p.pregunta} ${p.claves}`);
      return { p, puntos: palabras.filter((w) => base.includes(w)).length };
    })
    .filter((x) => x.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos)
    .map((x) => x.p);
};

// Ventana tipo chat: tocas una duda (o la escribes) y aparece la respuesta
const ModalAyuda = ({ visible, onCerrar, onNavegar, isDark }) => {
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Calendario'];
  const scrollRef = useRef(null);
  const [busqueda, setBusqueda] = useState('');
  const [hechas, setHechas] = useState([]);
  const desplazar = useRef(false);
  useEffect(() => {
    if (!visible) {
      setHechas([]);
      setBusqueda('');
    }
  }, [visible]);
  const disponibles = PREGUNTAS_AYUDA.filter((p) => !p.soloAdmin || rolUsuarioActivoGlobal === 'administrador');
  const sugeridas = buscarAyuda(
    busqueda,
    disponibles.filter((p) => !hechas.includes(p.id)),
  );
  const preguntar = (p) => {
    setHechas((prev) => [...prev, p.id]);
    setBusqueda('');
    desplazar.current = true;
  };
  // Al aparecer una respuesta nueva, la ventana baja hasta esa pregunta para que se lea completa
  const alAcomodar = (id, e) => {
    if (!desplazar.current || id !== hechas[hechas.length - 1]) return;
    desplazar.current = false;
    const y = e.nativeEvent.layout.y;
    setTimeout(() => {
      if (scrollRef.current) scrollRef.current.scrollTo({ y: Math.max(0, y - 8), animated: true });
    }, 30);
  };
  const burbujaBot = { alignSelf: 'flex-start', maxWidth: '88%', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 22, borderTopLeftRadius: 6, paddingVertical: 12, paddingHorizontal: 15, marginBottom: 10 };
  const burbujaTu = { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: paleta.fondo, borderRadius: 22, borderTopRightRadius: 6, paddingVertical: 10, paddingHorizontal: 15, marginBottom: 10 };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.modalOverlay, { justifyContent: 'center' }]}>
        <View style={{ width: '92%', maxWidth: 520, height: '82%', maxHeight: 680, backgroundColor: colors.background, borderRadius: 32, borderWidth: 1, borderColor: colors.cardBorder, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: paleta.fondo, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="help-circle" size={20} color={paleta.texto} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textMain }}>Ayuda</Text>
              <Text style={{ fontSize: 12, color: colors.textSub }}>Preguntas frecuentes</Text>
            </View>
            <TouchableOpacity onPress={onCerrar} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }} accessibilityLabel="Cerrar ayuda">
              <Feather name="x" size={22} color={colors.textSub} />
            </TouchableOpacity>
          </View>

          <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            <View style={burbujaBot}>
              <Text style={{ fontSize: 15, lineHeight: 22, color: colors.textMain }}>¡Hola! Toca tu duda o escríbela abajo.</Text>
            </View>
            {hechas.map((id) => {
              const p = PREGUNTAS_AYUDA.find((x) => x.id === id);
              if (!p) return null;
              return (
                <View key={id} onLayout={(e) => alAcomodar(id, e)}>
                  <View style={burbujaTu}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: paleta.texto }}>{p.pregunta}</Text>
                  </View>
                  <View style={burbujaBot}>
                    <Text style={{ fontSize: 15, lineHeight: 22, color: colors.textMain }}>{p.respuesta}</Text>
                    {p.ir ? (
                      <TouchableOpacity
                        onPress={() => {
                          onCerrar();
                          onNavegar(p.ir.pantalla, p.ir.params);
                        }}
                        style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: paleta.fondo }}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '700', color: paleta.texto }}>{p.ir.texto}</Text>
                        <Feather name="arrow-right" size={14} color={paleta.texto} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })}
            {busqueda.trim() !== '' && sugeridas.length === 0 ? (
              <View style={burbujaBot}>
                <Text style={{ fontSize: 15, lineHeight: 22, color: colors.textMain }}>No encontré esa duda. Prueba con otras palabras o pregúntale a un administrador.</Text>
              </View>
            ) : null}
            {sugeridas.length > 0 ? <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSub, marginTop: hechas.length ? 6 : 2, marginBottom: 8 }}>{busqueda.trim() ? 'Dudas que coinciden' : hechas.length ? 'Otras dudas' : 'Dudas frecuentes'}</Text> : null}
            {sugeridas.map((p) => (
              <TouchableOpacity key={p.id} onPress={() => preguntar(p)} style={{ alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardBg, marginBottom: 8 }}>
                <Text style={{ fontSize: 14, color: colors.textMain }}>{p.pregunta}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: colors.cardBorder }}>
            <Feather name="search" size={18} color={colors.textSub} />
            <TextInput style={{ flex: 1, fontSize: 15, color: colors.inputText, paddingVertical: 8, outlineStyle: 'none' }} placeholder="Escribe tu duda" placeholderTextColor={colors.textSub} value={busqueda} onChangeText={setBusqueda} />
            {busqueda ? (
              <TouchableOpacity onPress={() => setBusqueda('')} style={{ padding: 4 }} accessibilityLabel="Borrar búsqueda">
                <Feather name="x-circle" size={18} color={colors.textSub} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Ícono de notificaciones: marco con dos cortes + círculo de aviso
const IconoNotificacion = ({ size = 26, color, activo }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3,7 A4,4 0 0 1 7,3 L14,3 M21,10 L21,17 A4,4 0 0 1 17,21 L7,21 A4,4 0 0 1 3,17 L3,7" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Circle cx={19} cy={5} r={3} fill={activo ? '#E5484D' : 'transparent'} stroke={activo ? '#E5484D' : color} strokeWidth={1.6} />
  </Svg>
);

// Ícono de "muchas personas" para las carpetas de equipos, en el mismo estilo que "users" de Feather
const IconoGrupoGrande = ({ size = 24, color }) => (
  <Svg width={size} height={size} viewBox="0 0 36 24" fill="none">
    <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={9} cy={7} r={4} stroke={color} strokeWidth={2} />
    <Path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M16 3.13a4 4 0 0 1 0 7.75" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M28 21v-2a4 4 0 0 0-4-4H16a4 4 0 0 0-4 4v2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx={20} cy={7} r={4} stroke={color} strokeWidth={2} />
    <Path d="M34 21v-2a4 4 0 0 0-3-3.87" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M27 3.13a4 4 0 0 1 0 7.75" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

// Modal para solicitar apoyo: cualquiera elegible, o alguien específico (cobertura o intercambio de fechas)
// Pone la primera letra de cada palabra en mayúscula (para mostrar nombres)
const ponerMayusculas = (t) =>
  (t || '')
    .split(' ')
    .map((p) => (p ? p.charAt(0).toUpperCase() + p.slice(1) : p))
    .join(' ');

// Nombre propio: "JUAN de la CRUZ" -> "Juan de la Cruz"
// Un nombre solo lleva letras (con acentos), espacios, puntos, guiones y apóstrofes
const nombreValido = (t) => /^[\p{L}][\p{L} .,'()\-]*$/u.test(String(t || '').trim());
const AVISO_NOMBRE = 'El nombre solo puede llevar letras, espacios, puntos, comas, paréntesis, guiones y apóstrofes.';

const nombrePropio = (t) =>
  String(t || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .split(' ')
    .map((p, i) => (i > 0 && ['de', 'del', 'la', 'las', 'los', 'y'].includes(p) ? p : p.replace(/\p{L}/u, (c) => c.toUpperCase())))
    .join(' ');

// Descarga una tabla como archivo CSV (se abre directo en Excel, con acentos)
const descargarTablaCSV = (nombreArchivo, encabezados, filas) => {
  const escapar = (valor) => `"${String(valor ?? '').replace(/"/g, '""')}"`;
  const csv = [encabezados, ...filas].map((fila) => fila.map(escapar).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
    document.body.removeChild(enlace);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Fecha y hora corta: "jue 5 nov · 5:23 pm"
const fechaHoraCorta = (iso) => {
  const d = new Date(iso);
  return `${DIAS_SEMANA_CORTOS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()} · ${horaBonita(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`)}`;
};

// Tarjeta de un usuario en Administración: nombre arriba y, abajo, usuario, PIN y botones chicos
const FilaUsuarioAdmin = ({ maestro, isDark, onAbrir, onCompartir, onCopiar, onEditar, onEliminar }) => {
  const colors = getColors(isDark);
  const boton = (icono, onPress, etiqueta, peligro) => (
    <TouchableOpacity onPress={onPress} accessibilityLabel={etiqueta} style={{ width: 36, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: peligro ? 'rgba(255, 183, 161, 0.2)' : 'rgba(74, 85, 104, 0.2)' }}>
      <Feather name={icono} size={15} color={peligro ? '#E89A84' : colors.textSub} />
    </TouchableOpacity>
  );
  return (
    <View style={{ backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, paddingVertical: 14, paddingHorizontal: 20, marginBottom: 10 }}>
      <TouchableOpacity onPress={onAbrir} disabled={!onAbrir} activeOpacity={0.7}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textMain }}>
          {ponerMayusculas(maestro.nombre_completo || maestro.nombre_usuario)}
          {maestro.nombre_usuario === usuarioActivoGlobal ? ' (Tú)' : ''}
        </Text>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSub }}>PIN {maestro.pin_acceso}</Text>
          <Text style={{ fontSize: 11.5, color: colors.textSub, marginTop: 1 }} numberOfLines={1}>
            {maestro.nombre_usuario}
          </Text>
        </View>
        {boton('share-2', onCompartir, 'Compartir accesos')}
        {boton('copy', onCopiar, 'Copiar accesos')}
        {boton('edit-2', onEditar, 'Editar usuario')}
        {boton('trash-2', onEliminar, 'Eliminar usuario', true)}
      </View>
    </View>
  );
};

// Devuelve un mapa { usuario en minúsculas: nombre completo } con la lista pública de usuarios
const cargarMapaNombres = async () => {
  const { data } = await supabase.rpc('nombres_publicos');
  const mapa = {};
  (data || []).forEach((m) => {
    mapa[(m.nombre_usuario || '').toLowerCase()] = m.nombre_completo || m.nombre_usuario;
  });
  return mapa;
};

// Revisa si una persona ya tiene predicación o clase de niños en una fecha.
// Devuelve un texto (por ejemplo "una clase con Niños ese día") o null si está libre.
// "ignorar" permite no contar la fecha que esa persona entregaría en un intercambio.
// Reglas de distancia (función conflicto_dia en la base de datos):
//  - para la iglesia: predicación, clase, presidir o Cena del Señor ese día; en domingo, también el anexo
//  - para el anexo: el otro anexo ese día; en domingo, también todo lo de la iglesia
// Turno de una actividad: 'tarde' si su grupo dice "tarde" o su hora es pm (antes de las 12); si no, 'manana'
const turnoDe = (texto) => {
  if (!texto) return null;
  const t = String(texto);
  if (/tarde/i.test(t)) return 'tarde';
  return /(^|[^0-9])([1-9]|1[01]):[0-9]{2}\s*pm/i.test(t) ? 'tarde' : 'manana';
};
const turnoFila = (f) => (f ? turnoDe(f.grupo || f.horario) : null);
const turnoSolicitud = (s) => (s ? turnoDe(s.clase_asignada_id ? s.grupo_clase : s.titulo_tema) : null);
const buscarConflictoDia = async (usuario, fecha, ignorar = {}, para = 'iglesia', turno = null) => {
  if (!usuario || !fecha) return null;
  const texto = (v) => (v ? String(v) : null);
  const { data, error } = await supabase.rpc('conflicto_dia', { p_usuario: usuario, p_fecha: fecha, p_ign_rol: texto(ignorar.rolId), p_ign_clase: texto(ignorar.claseId), p_ign_anexo: texto(ignorar.anexoId), p_para: para, p_turno: para === 'anexo' ? null : turno });
  if (error) return null; // la base de datos lo vuelve a revisar al aceptar
  return data || null;
};
// Cada tipo de solicitud de apoyo: de qué tabla es la fecha, cómo se ignora y cómo se describe
const TIPOS_APOYO = {
  clase: { tabla: 'clases_asignadas', id: 'clase_asignada_id', idOtro: 'clase_asignada_id_intercambio', ignorar: (id) => ({ claseId: id }), para: 'iglesia', detalle: (f) => f.grupo },
  rol: { tabla: 'programa_servicios', id: 'programa_servicio_id', idOtro: 'programa_servicio_id_intercambio', ignorar: (id) => ({ rolId: id }), para: 'iglesia', detalle: (f) => f.horario },
  anexo: { tabla: 'anexo_rol', id: 'anexo_rol_id', idOtro: 'anexo_rol_id_intercambio', ignorar: (id) => ({ anexoId: id }), para: 'anexo', detalle: (f) => `${f.lugar} • ${horaAnexo(f.fecha, f.lugar)}` },
};
const tipoApoyo = (sol) => TIPOS_APOYO[sol.clase_asignada_id ? 'clase' : sol.grupo_clase === 'Anexo' ? 'anexo' : 'rol'];
const areaApoyo = (sol) => (sol.clase_asignada_id ? 'ninos' : sol.grupo_clase === 'Anexo' ? 'anexo' : 'predicaciones');

// ---- OFERTAS DE INTERCAMBIO: vencen a las 48 horas si nadie responde ----
const HORAS_OFERTA = 48;
const ofertaVigente = (o) => o.estado === 'Pendiente' && Date.now() - new Date(o.creado_en).getTime() < HORAS_OFERTA * 3600000;
const fechaLargaOferta = (fechaTexto) => (fechaTexto ? new Date(fechaTexto + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) : '');

// ---- NOTIFICACIONES: avisos de apoyo para el usuario activo ----
const claveVistas = () => `notificaciones_vistas_${(usuarioActivoGlobal || '').toLowerCase()}`;
const claveHoras = () => `notificaciones_horas_${(usuarioActivoGlobal || '').toLowerCase()}`;
const claveVistasHora = () => `notificaciones_vistas_hora_${(usuarioActivoGlobal || '').toLowerCase()}`;

// Fecha y hora de un aviso: "Hoy 9:00 am", "Ayer 3:15 pm" o "Lun 19 oct, 9:00 am"
const cuandoAviso = (iso) => {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return '';
  const hoy = new Date();
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
  const hora = horaBonita(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`);
  if (d.toDateString() === hoy.toDateString()) return `Hoy ${hora}`;
  if (d.toDateString() === ayer.toDateString()) return `Ayer ${hora}`;
  return `${DIAS_SEMANA_CORTOS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}${d.getFullYear() !== hoy.getFullYear() ? ' ' + d.getFullYear() : ''}, ${hora}`;
};

const marcarNotificacionesVistas = async (items) => {
  try {
    const claves = items.map((n) => n.clave).slice(0, 300);
    await AsyncStorage.setItem(claveVistas(), JSON.stringify(claves));
    // La primera vez que se vio cada aviso (para quitar los informativos a los 3 días)
    const antes = JSON.parse((await AsyncStorage.getItem(claveVistasHora())) || '{}');
    const ahora = new Date().toISOString();
    const horas = {};
    claves.forEach((k) => (horas[k] = antes[k] || ahora));
    await AsyncStorage.setItem(claveVistasHora(), JSON.stringify(horas));
  } catch (e) {
    console.error('No se pudieron guardar las notificaciones vistas:', e);
  }
};

// Devuelve { items, vistas }. Cada item: { clave, accion, mensaje, detalle }
//  - accion = true: algo que la persona puede responder (dirigida a ella o general para quien esté libre)
//  - accion = false: aviso informativo para el coordinador (alguien de su equipo pide apoyo o lo aceptaron)
const obtenerNotificaciones = async () => {
  const items = [];
  try {
    const yo = (usuarioActivoGlobal || '').toLowerCase();
    const hoy = fechaISO(new Date());
    const { data: lista } = await supabase.rpc('nombres_publicos');
    const mapa = {};
    (lista || []).forEach((m) => {
      mapa[(m.nombre_usuario || '').toLowerCase()] = m.nombre_completo || m.nombre_usuario;
    });
    const nom = (u) => ponerMayusculas(mapa[(u || '').toLowerCase()] || u);
    const yoInfo = (lista || []).find((m) => (m.nombre_usuario || '').toLowerCase() === yo);
    const soyElegibleClases = !!(yoInfo && yoInfo.elegible_clases_ninos);
    const soyElegiblePred = !!(yoInfo && yoInfo.elegible_predicaciones);
    const soyElegibleAnexo = !!(yoInfo && yoInfo.elegible_anexo);

    const { data: reqs } = await supabase.from('solicitudes_sustitucion').select('*').or(`fecha_referencia.is.null,fecha_referencia.gte.${hoy}`).order('creado_en', { ascending: false }).range(0, 499);
        const solicitudes = reqs || [];
    let ofertasTodas = [];
    if (solicitudes.length > 0) {
      const { data: of } = await supabase.from('ofertas_intercambio').select('*').in('solicitud_id', solicitudes.map((s) => s.id));
      ofertasTodas = of || [];
    }

    const idsClases = [...new Set(solicitudes.filter((s) => s.clase_asignada_id).map((s) => s.clase_asignada_id))];
    const coordPorClase = {};
    if (idsClases.length > 0) {
      const { data: cl } = await supabase.from('clases_asignadas').select('id, coordinador').in('id', idsClases);
      (cl || []).forEach((c) => {
        coordPorClase[c.id] = (c.coordinador || '').toLowerCase();
      });
    }
    const irTablon = (s) => ({ pantalla: 'Tablon', params: { solicitudId: s.id, ...(s.grupo_clase === 'Predicaciones' || s.grupo_clase === 'Anexo' ? { soloGrupo: s.grupo_clase } : { excluirGrupo: 'Predicaciones' }) } });
    const cuando = (s) => `${s.titulo_tema}${s.grupo_clase ? ' • ' + s.grupo_clase : ''}${s.tipo_intercambio === 'intercambio' ? ' • Intercambio de fechas' : ''}`;

    for (const s of solicitudes) {
      const solicitante = (s.maestro_solicitante || '').toLowerCase();
      const esClase = !!s.clase_asignada_id;
      const antes = items.length;
      if (s.estado === 'Pendiente' && (s.maestro_destino || '').toLowerCase() === yo) {
        items.push({ clave: `dir:${s.id}`, fecha: s.creado_en, accion: true, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} te pide apoyo`, detalle: cuando(s) });
      } else if (s.estado === 'Pendiente' && esClase && !s.maestro_destino && solicitante !== yo && soyElegibleClases && s.fecha_referencia) {
        const conflicto = await buscarConflictoDia(usuarioActivoGlobal, s.fecha_referencia, {}, 'iglesia', turnoSolicitud(s));
        if (!conflicto) items.push({ clave: `gen:${s.id}`, fecha: s.creado_en, accion: true, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} pide apoyo y tú estás libre`, detalle: cuando(s) });
      }
      if (s.estado === 'Pendiente' && !esClase && s.grupo_clase === 'Predicaciones' && !s.maestro_destino && solicitante !== yo && soyElegiblePred && s.fecha_referencia) {
        const conflictoPred = await buscarConflictoDia(usuarioActivoGlobal, s.fecha_referencia, {}, 'iglesia', turnoSolicitud(s));
        if (!conflictoPred) items.push({ clave: `gen-rol:${s.id}`, fecha: s.creado_en, accion: true, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} pide apoyo en una predicación y tú estás libre`, detalle: cuando(s) });
      }
      if (s.estado === 'Pendiente' && s.grupo_clase === 'Anexo' && !s.maestro_destino && solicitante !== yo && soyElegibleAnexo && s.fecha_referencia) {
        const conflictoAnexo = await buscarConflictoDia(usuarioActivoGlobal, s.fecha_referencia, {}, 'anexo');
        if (!conflictoAnexo) items.push({ clave: `gen-anx:${s.id}`, fecha: s.creado_en, accion: true, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} pide apoyo en el anexo y tú estás libre`, detalle: cuando(s) });
      }
            if (s.estado === 'Cubierta' && solicitante === yo && s.maestro_suplente && !ofertasTodas.some((o) => o.solicitud_id === s.id && o.estado === 'Aceptada' && (o.respondido_por || '').toLowerCase() === yo)) {
        items.push({ clave: `acepto:${s.id}`, fecha: s.cubierta_en, accion: false, destino: irTablon(s), mensaje: `${nom(s.maestro_suplente)} aceptó ${s.tipo_intercambio === 'intercambio' ? 'el intercambio contigo' : 'cubrirte'}`, detalle: cuando(s) });
      }
      if (recibeAvisosArea(areaApoyo(s)) && items.length === antes && solicitante !== yo && !(esClase && coordPorClase[s.clase_asignada_id] === yo)) {
        if (s.estado === 'Pendiente') items.push({ clave: `admin-pide:${s.id}`, fecha: s.creado_en, accion: false, abierta: true, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} pide apoyo`, detalle: cuando(s) });
        else if (s.estado === 'Cubierta' && s.maestro_suplente && (s.maestro_suplente || '').toLowerCase() !== yo) items.push({ clave: `admin-acepta:${s.id}`, fecha: s.cubierta_en, accion: false, destino: irTablon(s), mensaje: `${nom(s.maestro_suplente)} aceptó cubrir a ${nom(s.maestro_solicitante)}`, detalle: cuando(s) });
      }
      if (esClase && coordPorClase[s.clase_asignada_id] === yo && solicitante !== yo) {
        if (s.estado === 'Pendiente' && items.length === antes) items.push({ clave: `coord-pide:${s.id}`, fecha: s.creado_en, accion: false, abierta: true, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} (tu equipo) pide apoyo`, detalle: cuando(s) });
                else if (s.estado === 'Cubierta') items.push({ clave: `coord-acepta:${s.id}`, fecha: s.cubierta_en, accion: false, destino: irTablon(s), mensaje: `${nom(s.maestro_suplente)} aceptó cubrir a ${nom(s.maestro_solicitante)}`, detalle: cuando(s) });
      }
      for (const o of ofertasTodas.filter((x) => x.solicitud_id === s.id)) {
        const ofertante = (o.ofertante || '').toLowerCase();
        const fechaOf = `${fechaLargaOferta(o.fecha_ofrecida)}${o.detalle ? ' • ' + o.detalle : ''}`;
        if (s.estado === 'Pendiente' && ofertaVigente(o) && solicitante === yo) items.push({ clave: `oferta:${o.id}`, fecha: o.creado_en, accion: true, destino: irTablon(s), mensaje: `${nom(o.ofertante)} te ofrece un intercambio`, detalle: `A cambio te da: ${fechaOf}` });
        else if (s.estado === 'Pendiente' && ofertaVigente(o) && recibeAvisosArea(areaApoyo(s)) && ofertante !== yo) items.push({ clave: `admin-oferta:${o.id}`, fecha: o.creado_en, accion: false, abierta: true, destino: irTablon(s), mensaje: `${nom(o.ofertante)} ofrece un intercambio a ${nom(s.maestro_solicitante)}`, detalle: `A cambio da: ${fechaOf}` });
        if (ofertante === yo) {
          if (o.estado === 'Aceptada') items.push({ clave: `oferta-si:${o.id}`, fecha: o.respondido_en, accion: false, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} aceptó tu intercambio`, detalle: `Te toca: ${fechaLargaOferta(s.fecha_referencia)} • ${s.titulo_tema}` });
          else if (o.estado === 'Rechazada') items.push({ clave: `oferta-no:${o.id}`, fecha: o.respondido_en, accion: false, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} no aceptó tu oferta`, detalle: `Ofreciste: ${fechaOf}` });
          else if (o.estado === 'Descartada') items.push({ clave: `oferta-desc:${o.id}`, fecha: o.respondido_en, accion: false, destino: irTablon(s), mensaje: `${nom(s.maestro_solicitante)} ya resolvió su solicitud`, detalle: `Ofreciste: ${fechaOf}` });
          else if (o.estado === 'Pendiente' && !ofertaVigente(o)) items.push({ clave: `oferta-vence:${o.id}`, fecha: new Date(new Date(o.creado_en).getTime() + HORAS_OFERTA * 3600000).toISOString(), accion: false, destino: irTablon(s), mensaje: `Venció tu oferta de intercambio a ${nom(s.maestro_solicitante)}`, detalle: `Ofreciste: ${fechaOf}` });
        }
      }
    }
        // Los avisos informativos (aceptaciones y respuestas a ofertas) se quitan a los 7 días, aunque la clase o predicación sea más adelante
    const DIAS_AVISO_INFO = 7;
    const limiteInfo = Date.now() - DIAS_AVISO_INFO * 86400000;
    const esInfo = (n) => /^(acepto|admin-acepta|coord-acepta|oferta-si|oferta-no|oferta-desc|oferta-vence):/.test(n.clave);
    // Y si ya los viste, se quitan a los 3 días de haberlos visto
    let vistoEn = {};
    try {
      vistoEn = JSON.parse((await AsyncStorage.getItem(claveVistasHora())) || '{}');
    } catch (e) {}
    const limiteVisto = Date.now() - 3 * 86400000;
    for (let i = items.length - 1; i >= 0; i--) {
      if (!esInfo(items[i])) continue;
      const viejo = items[i].fecha && new Date(items[i].fecha).getTime() < limiteInfo;
      const visto = vistoEn[items[i].clave] && new Date(vistoEn[items[i].clave]).getTime() < limiteVisto;
      if (viejo || visto) items.splice(i, 1);
    }
    // ---- RECORDATORIOS: clases, equipo y rol (desaparecen solos cuando pasa la fecha) ----
    const recordatorios = [];
    const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
    const hoyD = new Date();
    const inicioSiguienteMes = fechaISO(new Date(hoyD.getFullYear(), hoyD.getMonth() + 1, 1));
    const finSiguienteMes = fechaISO(new Date(hoyD.getFullYear(), hoyD.getMonth() + 2, 0));
    // Del día 1 al 7 de cada mes se avisa lo del próximo mes (es cuando se habilita su vista)
    const avisoProximoMes = hoyD.getDate() <= 7;
    const [{ data: misClases }, { data: miRol }] = await Promise.all([supabase.from('clases_asignadas').select('id, fecha, grupo, nombre_usuario, coordinador').gte('fecha', hoy).lte('fecha', finSiguienteMes).or(`nombre_usuario.ilike.${usuarioActivoGlobal},coordinador.ilike.${usuarioActivoGlobal}`), supabase.from('programa_servicios').select('id, fecha, horario, estado_confirmacion').gte('fecha', hoy).ilike('nombre_usuario', usuarioActivoGlobal).order('fecha', { ascending: true })]);
    const pendientesPropios = new Set(solicitudes.filter((s) => s.estado === 'Pendiente' && s.clase_asignada_id && (s.maestro_solicitante || '').toLowerCase() === yo).map((s) => s.clase_asignada_id));
    const equiposVistos = new Set();
    (misClases || []).forEach((c) => {
      const d = diasEntre(hoy, c.fecha);
      const mia = (c.nombre_usuario || '').toLowerCase() === yo;
      const irTemas = destinoDeGrupo(c.grupo);
      if (d <= 4 && mia) {
        if (pendientesPropios.has(c.id)) recordatorios.push({ clave: `rec-pend:${c.id}`, accion: false, abierta: true, destino: { pantalla: 'Tablon', params: { excluirGrupo: 'Predicaciones' } }, mensaje: 'Tu solicitud de apoyo para este domingo sigue pendiente', detalle: `Recordatorio • ${c.grupo}` });
        else if ((GRUPOS_INFO[c.grupo] || {}).cuidado) recordatorios.push({ clave: `rec-clase:${c.id}:${d <= 2 ? 'v' : 'm'}`, accion: false, destino: irTemas, mensaje: 'Este domingo te toca cubrir cuneros', detalle: `Recordatorio • ${c.grupo}` });
        else recordatorios.push({ clave: `rec-clase:${c.id}:${d <= 2 ? 'v' : 'm'}`, accion: false, destino: irTemas, mensaje: d <= 2 ? 'Este domingo tienes clase, ¿ya estás listo?' : 'Este domingo tienes clase', detalle: `Prepara tu tema • ${c.grupo}` });
      }
      if (d <= 2 && !mia && (c.coordinador || '').toLowerCase() === yo && !equiposVistos.has(`${c.fecha}:${c.grupo}`)) {
        equiposVistos.add(`${c.fecha}:${c.grupo}`);
        recordatorios.push({ clave: `rec-equipo:${c.fecha}:${c.grupo}`, accion: false, destino: irTemas, mensaje: 'Este domingo le toca a tu equipo', detalle: `Recordatorio • ${c.grupo}` });
      }
    });
    if (avisoProximoMes) {
      const claveMes = inicioSiguienteMes.slice(0, 7);
      const delMes = (misClases || []).filter((c) => c.fecha >= inicioSiguienteMes);
      const propia = delMes.find((c) => (c.nombre_usuario || '').toLowerCase() === yo);
      const deEquipo = delMes.find((c) => (c.coordinador || '').toLowerCase() === yo);
      if (propia) recordatorios.push({ clave: `rec-mes:${claveMes}:clases`, accion: false, destino: { pantalla: 'Grupos' }, mensaje: (GRUPOS_INFO[propia.grupo] || {}).cuidado ? 'Ya puedes consultar tus fechas de cuneros del próximo mes' : 'Ya puedes ir preparando tus clases del próximo mes', detalle: `Consulta los temas en la app • ${propia.grupo}` });
      if (deEquipo) recordatorios.push({ clave: `rec-mes:${claveMes}:equipo`, accion: false, destino: { pantalla: 'Grupos' }, mensaje: 'Ya puedes revisar los grupos que coordinas el próximo mes', detalle: 'Recordatorio • Coordinas' });
      const rolMes = (miRol || []).find((r) => r.fecha >= inicioSiguienteMes && r.fecha <= finSiguienteMes);
      if (rolMes) recordatorios.push({ clave: `rec-mes:${claveMes}:rol`, accion: false, destino: { pantalla: 'MiRol', params: { servicioId: rolMes.id } }, mensaje: 'El próximo mes tienes predicaciones programadas', detalle: 'Recordatorio • Mi rol' });
    }
    let porConfirmarLejos = null;
    (miRol || []).forEach((r) => {
      const d = diasEntre(hoy, r.fecha);
      const confirmada = r.estado_confirmacion === 'confirmado';
      const tipo = calcularTipo(r.fecha, r.horario).toLowerCase();
      if (d <= 15) {
        const cuando = d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`;
        const etapa = d <= 1 ? 'cerca' : d <= 3 ? '3' : d <= 7 ? '7' : '15';
        recordatorios.push({ clave: `rec-rol:${r.id}:${confirmada ? 'c' : 'p'}:${etapa}`, accion: !confirmada, destino: { pantalla: 'MiRol', params: { servicioId: r.id } }, mensaje: `Tienes una ${tipo} ${cuando}`, detalle: confirmada ? 'Recordatorio • Mi rol' : 'Toca para confirmarla en Mi rol' });
      } else if (!confirmada && !porConfirmarLejos) porConfirmarLejos = r;
    });
    if (porConfirmarLejos) recordatorios.push({ clave: 'rec-rol-pend', accion: true, destino: { pantalla: 'MiRol', params: { servicioId: porConfirmarLejos.id } }, mensaje: 'Tienes fechas por confirmar en tu rol', detalle: 'Toca para revisarlas en Mi rol' });
    // Anexo: 15 días antes en adelante; las que están lejos y sin confirmar, en un solo aviso
    const { data: miAnexo } = await supabase.from('anexo_rol').select('id, fecha, lugar, estado_confirmacion').gte('fecha', hoy).ilike('nombre_usuario', usuarioActivoGlobal).order('fecha', { ascending: true });
    let anexoLejos = null;
    (miAnexo || []).forEach((r) => {
      const d = diasEntre(hoy, r.fecha);
      const confirmada = r.estado_confirmacion === 'confirmado';
      if (d <= 15) {
        const cuando = d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`;
        const etapa = d <= 1 ? 'cerca' : d <= 3 ? '3' : d <= 7 ? '7' : '15';
        recordatorios.push({ clave: `anx-rol:${r.id}:${confirmada ? 'c' : 'p'}:${etapa}`, accion: !confirmada, destino: { pantalla: 'RolAnexo', params: { anexoId: r.id } }, mensaje: `Tienes clase en el anexo de ${r.lugar} ${cuando}`, detalle: confirmada ? `Recordatorio • ${horaAnexo(r.fecha, r.lugar)}` : 'Toca para confirmarla en el rol del anexo' });
      } else if (!confirmada && !anexoLejos) anexoLejos = r;
    });
    if (anexoLejos) recordatorios.push({ clave: 'anx-pend', accion: true, destino: { pantalla: 'RolAnexo', params: { anexoId: anexoLejos.id } }, mensaje: 'Tienes fechas del anexo por confirmar', detalle: 'Toca para revisarlas en el rol del anexo' });
    items.unshift(...recordatorios);
    // ---- CENA DEL SEÑOR: invitación por responder (con botones), asignación y lugares que faltan ----
    const { data: turnosCena } = await supabase.from('cena_turnos').select('id, fecha, posicion, nombre_usuario, estado, asignado_por, invitado_en, respondido_en').gte('fecha', hoy).in('estado', ['invitado', 'confirmado']);
    (turnosCena || [])
      .filter((t) => (t.nombre_usuario || '').toLowerCase() === yo)
      .forEach((t) => {
        if (t.estado === 'invitado') items.unshift({ clave: `cena-inv:${t.id}`, fecha: t.invitado_en, accion: true, cenaTurno: t.id, destino: { pantalla: 'Cena' }, mensaje: 'Confirma tu apoyo para la Cena del Señor', detalle: `${fechaLargaCena(t.fecha)} • ${t.posicion === 0 ? 'Presidir' : 'Servir la mesa'}` });
        else if (t.asignado_por) items.unshift({ clave: `cena-asig:${t.id}`, fecha: t.respondido_en, accion: false, destino: { pantalla: 'Cena' }, mensaje: 'Fuiste asignado para la Cena del Señor', detalle: `${fechaLargaCena(t.fecha)} • ${t.posicion === 0 ? 'Presides' : `Posición ${t.posicion}`}` });
      });
    const ahoraCena = new Date();
        if (recibeAvisosArea('predicaciones') && ((ahoraCena.getDay() === 6 && ahoraCena.getHours() >= 12) || ahoraCena.getDay() === 0)) {
      const domingoCena = proximoDomingo();
      const faltan = 7 - new Set((turnosCena || []).filter((t) => t.fecha === domingoCena && t.estado === 'confirmado').map((t) => t.posicion)).size;
            if (faltan > 0) items.unshift({ clave: `cena-faltan:${domingoCena}:${faltan}`, accion: true, destino: { pantalla: 'Cena' }, mensaje: `Faltan ${faltan} lugar(es) para la Cena del Señor`, detalle: 'Toca para asignarlos' });
    }
        // ---- PETICIONES: por aprobar y por orar (admin con el aviso encendido, o encargado de peticiones) ----
    if (recibeAvisosArea('peticiones')) {
      const [{ count: porAprobar }, { count: porOrar }] = await Promise.all([
        supabase.from('peticiones_oracion').select('id', { count: 'exact', head: true }).eq('visibilidad', 'publica').eq('publicacion', 'Por aprobar'),
        supabase.from('peticiones_oracion').select('id', { count: 'exact', head: true }).eq('estado', 'Pendiente').or('visibilidad.eq.encargado,publicacion.eq.Publicada'),
      ]);
      if (porOrar > 0) items.unshift({ clave: `pet-pend:${porOrar}`, accion: false, abierta: true, destino: { pantalla: 'Peticiones', params: { vista: 'recibidas', filtro: 'orar' } }, mensaje: porOrar === 1 ? 'Hay 1 petición de oración pendiente' : `Hay ${porOrar} peticiones de oración pendientes`, detalle: 'Toca para verlas' });
      if (porAprobar > 0) items.unshift({ clave: `pet-aprobar:${porAprobar}`, accion: true, destino: { pantalla: 'Peticiones', params: { vista: 'recibidas', filtro: 'aprobar' } }, mensaje: porAprobar === 1 ? 'Hay 1 petición de oración por aprobar' : `Hay ${porAprobar} peticiones de oración por aprobar`, detalle: 'Toca para revisarlas' });
    }
    // ---- RESPALDO: del 1 al 5 de enero, recordar a los admins descargar el respaldo del año que terminó ----
    {
      const h = new Date();
      const temporada = h.getMonth() === 0 && h.getDate() <= 5;
      if (temporada && rolUsuarioActivoGlobal === 'administrador') {
        const anio = h.getFullYear() - 1;
        items.push({ clave: `respaldo:${anio}`, fecha: h.toISOString(), accion: false, destino: { pantalla: 'Admin', params: { seccion: 'respaldo' } }, mensaje: `Fin de año: descarga el respaldo de ${anio}`, detalle: 'Administración → Respaldo. Guárdalo en tu Drive.' });
      }
    }
    // ---- PETICIONES: al hermano, cuando una suya no se publicó (con el motivo) ----
    const { data: noPublicadas } = await supabase.from('peticiones_oracion').select('id, nombre_usuario, motivo, revisada_en').eq('publicacion', 'No publicada');
    (noPublicadas || [])
      .filter((p) => (p.nombre_usuario || '').toLowerCase() === (usuarioActivoGlobal || '').toLowerCase())
      .filter((p) => !p.revisada_en || Date.now() - new Date(p.revisada_en).getTime() < 7 * 86400000)
      .forEach((p) => items.unshift({ clave: `pet-nopub:${p.id}:${p.revisada_en}`, fecha: p.revisada_en, accion: false, destino: { pantalla: 'Peticiones', params: { vista: 'enviar' } }, mensaje: 'Tu petición de oración no se publicó', detalle: `Motivo: ${p.motivo || 'Otro motivo'} · Toca para editarla` }));
    // ---- Área de cada aviso, para su etiqueta de color ----
    const solPorId = {};
    solicitudes.forEach((s) => (solPorId[s.id] = s));
    const ofPorId = {};
    ofertasTodas.forEach((o) => (ofPorId[o.id] = o));
    items.forEach((n) => {
      if (!n.area) n.area = areaDeAviso(n.clave, solPorId, ofPorId);
    });
  } catch (e) {
    console.error('Error leyendo notificaciones:', e);
  }
  // Los recordatorios no tienen fecha en la base: se usa la primera vez que aparecieron
  try {
    const horas = JSON.parse((await AsyncStorage.getItem(claveHoras())) || '{}');
    const ahora = new Date().toISOString();
    const guardar = {};
    items.forEach((n) => {
      if (n.fecha) return;
      n.fecha = horas[n.clave] || ahora;
      guardar[n.clave] = n.fecha;
    });
    await AsyncStorage.setItem(claveHoras(), JSON.stringify(guardar));
  } catch (e) {}
  let vistas = [];
  try {
    vistas = JSON.parse((await AsyncStorage.getItem(claveVistas())) || '[]');
  } catch (e) {}
  return { items, vistas };
};

const ModalSolicitarApoyo = ({ visible, maestrosElegibles, usuarioPropio, isDark, onCancelar, onConfirmar, tipoItem = 'rol', item = null }) => {
  const colors = getColors(isDark);
  const [paso, setPaso] = useState('inicio');
  const [texto, setTexto] = useState('');
  const [destino, setDestino] = useState(null);
  const [fechasDestino, setFechasDestino] = useState([]);
  const [cargandoFechas, setCargandoFechas] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (visible) {
      setPaso('inicio');
      setTexto('');
      setDestino(null);
      setFechasDestino([]);
      setAviso('');
    }
  }, [visible]);

  const formatearFechaCorta = (fechaTexto) => new Date(fechaTexto + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

  const confirmarConChequeo = async (tipo, fechaOtra, idOtro, filaOtra = null) => {
    setAviso('');
    if (item) {
      const nombreDestino = ponerMayusculas(destino.nombre_completo || destino.nombre_usuario);
      const t = TIPOS_APOYO[tipoItem];
      const ignDestino = tipo === 'intercambio' ? t.ignorar(idOtro) : {};
      const c1 = await buscarConflictoDia(destino.nombre_usuario, item.fecha, ignDestino, t.para, turnoFila(item));
      if (c1) return setAviso(`${nombreDestino} ya tiene ${c1}, así que no puede cubrirte.`);
      if (tipo === 'intercambio' && fechaOtra) {
        const ignPropio = t.ignorar(item.id);
        const c2 = await buscarConflictoDia(item.nombre_usuario || usuarioPropio, fechaOtra, ignPropio, t.para, turnoFila(filaOtra));
        if (c2) return setAviso(`Ya tienes ${c2}, no puedes tomar esa fecha.`);
      }
    }
    onConfirmar({ destino: destino.nombre_usuario, tipo, fechaIntercambioId: tipo === 'intercambio' ? idOtro : null });
  };

  const resultados = texto.length > 0 ? maestrosElegibles.filter((m) => m.nombre_usuario.toLowerCase() !== usuarioPropio.toLowerCase() && (m.nombre_completo || m.nombre_usuario).toLowerCase().includes(texto.toLowerCase())) : [];

  const elegirIntercambio = async () => {
    setCargandoFechas(true);
    setPaso('fecha');
    const hoy = fechaISO(new Date());
    const { data } = await supabase
      .from(TIPOS_APOYO[tipoItem].tabla)
      .select('*')
      .ilike('nombre_usuario', destino.nombre_usuario)
      .gte('fecha', hoy)
      .order('fecha', { ascending: true });
    setFechasDestino(data || []);
    setCargandoFechas(false);
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={[styles.modalOverlay, { justifyContent: 'flex-start', paddingTop: 40 }]}>
        <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
          <Text style={[styles.title, { color: colors.textMain, marginBottom: 15 }]}>Solicitar apoyo</Text>

          {paso === 'inicio' && (
            <>
              <Text style={{ color: colors.textSub, marginBottom: 20 }}>¿Tienes a alguien específico en mente para pedirle el cambio?</Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => setPaso('buscar')}>
                <Text style={styles.primaryButtonText}>Sí, alguien específico</Text>
              </TouchableOpacity>
                            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder }]} onPress={() => setPaso('general')}>
                <Text style={[styles.primaryButtonText, { color: colors.textMain }]}>No, cualquiera elegible</Text>
              </TouchableOpacity>
            </>
          )}

          {paso === 'general' && (
            <>
              <Text style={{ color: colors.textSub, marginBottom: 15 }}>Se lo pedirás a cualquiera que pueda apoyarte. ¿Qué necesitas?</Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => onConfirmar({ destino: null, tipo: null, fechaIntercambioId: null })}>
                <Text style={styles.primaryButtonText}>Solo que me cubran</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder }]} onPress={() => onConfirmar({ destino: null, tipo: 'intercambio', fechaIntercambioId: null })}>
                <Text style={[styles.primaryButtonText, { color: colors.textMain }]}>Busco intercambio</Text>
              </TouchableOpacity>
              <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 6 }}>Con intercambio, quien responda te propone una de sus fechas y tú decides si la aceptas.</Text>
            </>
          )}

          {paso === 'buscar' && (
            <>
              <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 10 }]} placeholder="Escribe un nombre..." placeholderTextColor={colors.textSub} value={texto} onChangeText={setTexto} autoFocus />
              <ScrollView style={{ maxHeight: 180 }}>
                {resultados.map((m) => (
                  <TouchableOpacity
                    key={m.nombre_usuario}
                    onPress={() => {
                      setDestino(m);
                      setPaso('tipo');
                    }}
                    style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}
                  >
                    <Text style={{ color: colors.textMain, fontSize: 14 }}>{ponerMayusculas(m.nombre_completo || m.nombre_usuario)}</Text>
                  </TouchableOpacity>
                ))}
                {texto.length > 0 && resultados.length === 0 && <Text style={{ color: colors.textSub, fontSize: 13, paddingVertical: 10 }}>Nadie elegible coincide con ese nombre.</Text>}
              </ScrollView>
            </>
          )}

          {paso === 'tipo' && destino && (
            <>
              <Text style={{ color: colors.textSub, marginBottom: 15 }}>Se lo pedirás a {ponerMayusculas(destino.nombre_completo || destino.nombre_usuario)}. ¿Cómo?</Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => confirmarConChequeo('cobertura', null, null)}>
                <Text style={styles.primaryButtonText}>Solo que me cubra</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder }]} onPress={elegirIntercambio}>
                <Text style={[styles.primaryButtonText, { color: colors.textMain }]}>Intercambio de fechas</Text>
              </TouchableOpacity>
            </>
          )}

          {paso === 'fecha' && (
            <>
              <Text style={{ color: colors.textSub, marginBottom: 15 }}>¿Cuál de sus fechas te gustaría tomar a cambio?</Text>
              {cargandoFechas ? (
                <ActivityIndicator color={colors.textSub} />
              ) : fechasDestino.length === 0 ? (
                <Text style={{ color: colors.textSub, fontSize: 13 }}>Esta persona no tiene fechas próximas para intercambiar.</Text>
              ) : (
                <ScrollView style={{ maxHeight: 180 }}>
                  {fechasDestino.map((f) => (
                    <TouchableOpacity key={f.id} onPress={() => confirmarConChequeo('intercambio', f.fecha, f.id, f)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
                      <Text style={{ color: colors.textMain, fontSize: 14 }}>
                        {formatearFechaCorta(f.fecha)} • {TIPOS_APOYO[tipoItem].detalle(f)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </>
          )}

          {aviso ? <Text style={{ color: '#C97A7A', marginTop: 14, fontSize: 13 }}>{aviso}</Text> : null}
          <TouchableOpacity onPress={onCancelar} style={{ marginTop: 20, alignItems: 'center' }}>
            <Text style={{ color: colors.textSub, fontSize: 14 }}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// Tarjeta del menú principal: esquinas muy redondeadas, ícono en círculo y título
// Ícono de la Cena del Señor: pan y copa (dibujado, porque no existe en la librería de íconos)
const IconoCena = ({ size = 24, color = '#000000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3.6 20.2C1.6 16.4 3.3 7.6 7.6 4.1C9.8 2.3 12 3 11.6 7C11.1 12 8.9 17.6 6.4 20.4C5.5 21.4 4.2 21.3 3.6 20.2Z" />
    <Path d="M5.3 9.6C6.6 8.9 8 8.7 9.6 8.9" />
    <Path d="M4.4 14.4C5.7 13.7 7 13.5 8.6 13.7" />
    <Path d="M13.6 3.2H21.4C22.1 6.6 21.6 10.4 17.5 11.6C13.4 10.4 12.9 6.6 13.6 3.2Z" />
    <Path d="M13.4 6.6H21.6" />
    <Path d="M17.5 11.6V20.4" />
    <Path d="M14.4 20.8H20.6" />
  </Svg>
);

// Olas (Bautismos)
const IconoOlas = ({ size = 24, color = '#000000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="miter">
    <Path d="M2.5 10 Q5.7 12.8 8.8 7.7 Q12 12.8 15.2 7.7 Q18.3 12.8 21.5 10" />
    <Path d="M2.5 16.4 Q5.7 19.2 8.8 14.1 Q12 19.2 15.2 14.1 Q18.3 19.2 21.5 16.4" />
  </Svg>
);

// Palomita de trazo (como hecha a mano) para marcar a quien ya confirmó
const IconoCheck = ({ size = 22, color = '#6FA884' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M2.6 13.3C3.3 12.4 4.5 12.3 5.3 13.1L9.2 17.2C12.4 12.8 16.3 8.9 20.7 5.8C21.6 5.2 22.6 6.3 21.9 7.1C17.9 11.1 14.2 15.4 11 20C10.4 20.9 9.1 21 8.4 20.2L2.9 14.6C2.6 14.2 2.4 13.7 2.6 13.3Z" />
  </Svg>
);

// ---- VISOR DE PDF: muestra las páginas dentro de la app (igual en iPhone, Android y PC) ----
// Usa pdf.js, que se carga una sola vez desde internet la primera vez que se abre un PDF
const cargarPdfJs = (() => {
  let promesa = null;
  return () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.reject(new Error('Sin navegador'));
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!promesa) {
      promesa = new Promise((resolver, rechazar) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
        s.onload = () => {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolver(window.pdfjsLib);
        };
        s.onerror = () => {
          promesa = null;
          rechazar(new Error('No se pudo cargar el visor'));
        };
        document.head.appendChild(s);
      });
    }
    return promesa;
  };
})();
// Enlace que fuerza la descarga del archivo (Supabase lo entiende con «download»)
const enlaceDescarga = (url) => `${url}${url.includes('?') ? '&' : '?'}download=`;

const VisorPDF = ({ url, titulo, onCerrar, isDark, categoria }) => {
  const colors = getColors(isDark);
  const marco = useRef(null);
  const contenedor = useRef(null);
  const documentoRef = useRef(null);
  const anchoBase = useRef(340);
  const zoomRef = useRef(1);
  const turnoDibujo = useRef(0);
  const espera = useRef(null);
  const aplicarZoomRef = useRef(null);
  const [estado, setEstado] = useState('cargando');
  const [zoom, setZoom] = useState(1);

  // Dibuja todas las páginas con la nitidez que pide el zoom actual
  const dibujar = async (alTerminarPrimera) => {
    const documento = documentoRef.current;
    const caja = contenedor.current;
    if (!documento || !caja) return;
    const turno = ++turnoDibujo.current;
    const z = zoomRef.current;
    const ratio = window.devicePixelRatio || 1;
    for (let n = 1; n <= documento.numPages; n++) {
      const pagina = await documento.getPage(n);
      if (turno !== turnoDibujo.current) return;
      const base = pagina.getViewport({ scale: 1 });
      const escalaCss = anchoBase.current / base.width;
      const alto = base.height * escalaCss;
      const nitidez = Math.min(ratio * z, 2400 / anchoBase.current);
      const vista = pagina.getViewport({ scale: escalaCss * nitidez });
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.floor(vista.width);
      lienzo.height = Math.floor(vista.height);
      lienzo.dataset.alto = String(alto);
      await pagina.render({ canvasContext: lienzo.getContext('2d'), viewport: vista }).promise;
      if (turno !== turnoDibujo.current) return;
      const zActual = zoomRef.current;
      Object.assign(lienzo.style, { width: `${anchoBase.current * zActual}px`, height: `${alto * zActual}px`, display: 'block', margin: '0 auto 12px', borderRadius: '10px', background: '#FFFFFF', flexShrink: '0' });
      const anterior = caja.children[n - 1];
      if (anterior) caja.replaceChild(lienzo, anterior);
      else caja.appendChild(lienzo);
      if (n === 1 && alTerminarPrimera) alTerminarPrimera();
    }
  };

  // Cambia el zoom (entre 100% y 400%) manteniendo en su lugar el punto que se está ampliando
  const aplicarZoom = (valor, cx, cy) => {
    const nuevo = Math.round(Math.min(4, Math.max(1, valor)) * 100) / 100;
    const anterior = zoomRef.current;
    const m = marco.current;
    const caja = contenedor.current;
    if (nuevo === anterior || !m || !caja) return;
    const x = cx === undefined ? m.clientWidth / 2 : cx;
    const y = cy === undefined ? m.clientHeight / 2 : cy;
    Array.from(caja.children).forEach((lienzo) => {
      lienzo.style.width = `${anchoBase.current * nuevo}px`;
      lienzo.style.height = `${Number(lienzo.dataset.alto) * nuevo}px`;
    });
    m.scrollLeft = ((m.scrollLeft + x) * nuevo) / anterior - x;
    m.scrollTop = ((m.scrollTop + y) * nuevo) / anterior - y;
    zoomRef.current = nuevo;
    setZoom(nuevo);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => dibujar(), 300);
  };
  aplicarZoomRef.current = aplicarZoom;

  // Pellizcar con dos dedos (celular y tablet) o Ctrl + rueda del ratón / pellizco en el touchpad (PC)
  const conectarGestos = (el) => {
    let inicio = null;
    const distancia = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const centro = (t) => {
      const r = el.getBoundingClientRect();
      return [(t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top];
    };
    el.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 2) inicio = { d: distancia(e.touches) || 1, z: zoomRef.current };
      },
      { passive: true },
    );
    el.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length !== 2 || !inicio) return;
        e.preventDefault();
        const [x, y] = centro(e.touches);
        aplicarZoomRef.current((inicio.z * distancia(e.touches)) / inicio.d, x, y);
      },
      { passive: false },
    );
    el.addEventListener(
      'touchend',
      (e) => {
        if (e.touches.length < 2) inicio = null;
      },
      { passive: true },
    );
    el.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        const r = el.getBoundingClientRect();
        aplicarZoomRef.current(zoomRef.current * Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top);
      },
      { passive: false },
    );
  };
  const refMarco = (el) => {
    if (el && el !== marco.current) conectarGestos(el);
    marco.current = el;
  };

  useEffect(() => {
    if (!url) return undefined;
    let cancelado = false;
    setEstado('cargando');
    zoomRef.current = 1;
    setZoom(1);
    documentoRef.current = null;
    (async () => {
      try {
        const pdfjs = await cargarPdfJs();
        const documento = await pdfjs.getDocument(url).promise;
        // Espera a que la ventana termine de abrir
        for (let i = 0; i < 40 && !contenedor.current; i++) await new Promise((r) => setTimeout(r, 50));
        const caja = contenedor.current;
        if (cancelado || !caja) return;
        while (caja.firstChild) caja.removeChild(caja.firstChild);
        anchoBase.current = Math.min(caja.clientWidth || 340, 860);
        documentoRef.current = documento;
        await dibujar(() => {
          if (!cancelado) setEstado('listo');
        });
      } catch (e) {
        if (!cancelado) setEstado('error');
      }
    })();
    return () => {
      cancelado = true;
      turnoDibujo.current++;
      clearTimeout(espera.current);
    };
  }, [url]);

  const botonZoom = { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' };
  return (
    <Modal visible={!!url} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 12 }}>
        <View style={{ width: '100%', maxWidth: 900, height: '92%', backgroundColor: colors.background, borderRadius: 28, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
            <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: colors.textMain }} numberOfLines={1}>
              {titulo}
            </Text>
            {url ? <BotonChico icono="download" texto="Descargar" categoria={categoria} isDark={isDark} onPress={() => Linking.openURL(enlaceDescarga(url))} /> : null}
            <TouchableOpacity onPress={onCerrar} accessibilityLabel="Cerrar" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }}>
              <Feather name="x" size={24} color={colors.textSub} />
            </TouchableOpacity>
          </View>
          <View ref={refMarco} style={{ flex: 1, overflow: 'auto', padding: 12 }}>
            {estado === 'cargando' ? <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} /> : null}
            {estado === 'error' ? <Text style={{ color: colors.textSub, textAlign: 'center', marginTop: 30, paddingHorizontal: 20 }}>No se pudo mostrar la vista previa. Puedes descargar el archivo con el botón de arriba.</Text> : null}
            <View ref={contenedor} style={{ width: '100%', flexShrink: 0 }} />
          </View>
          {estado === 'listo' ? (
            <View style={{ position: 'absolute', right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 999, padding: 4, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 10 }}>
              <TouchableOpacity onPress={() => aplicarZoom(zoom / 1.25)} accessibilityLabel="Alejar" style={[botonZoom, { opacity: zoom <= 1 ? 0.35 : 1 }]}>
                <Feather name="minus" size={20} color={colors.textMain} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => aplicarZoom(1)} accessibilityLabel="Tamaño original" style={{ minWidth: 52, alignItems: 'center' }}>
                <Text style={{ color: colors.textMain, fontWeight: '700', fontSize: 13 }}>{Math.round(zoom * 100)}%</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => aplicarZoom(zoom * 1.25)} accessibilityLabel="Acercar" style={[botonZoom, { opacity: zoom >= 4 ? 0.35 : 1 }]}>
                <Feather name="plus" size={20} color={colors.textMain} />
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const TarjetaMenu = ({ icono, titulo, subtitulo, detalle, categoria, pronto, etiqueta, isDark, columnas, esUltima, total, onPress, compacta }) => {
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria];
  // En el inicio del celular: una columna, ícono a la izquierda y título a la derecha
  if (compacta && columnas === 1) {
    return (
      <TouchableOpacity activeOpacity={0.85} accessibilityLabel={titulo} onPress={onPress} style={{ width: '100%', minHeight: 116, borderRadius: 42, backgroundColor: paleta.fondo, overflow: 'hidden', paddingVertical: 18, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ pointerEvents: 'none', position: 'absolute', right: -36, top: -54, width: 160, height: 160, borderRadius: 999, backgroundColor: isDark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.30)' }} />
        <View style={{ pointerEvents: 'none', position: 'absolute', right: 90, bottom: -60, width: 110, height: 110, borderRadius: 999, backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.18)' }} />
        <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: isDark ? 'rgba(255,255,255,0.50)' : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>{icono === 'cena' ? <IconoCena size={25} color={paleta.texto} /> : icono === 'olas' ? <IconoOlas size={25} color={paleta.texto} /> : <Feather name={icono} size={25} color={paleta.texto} />}</View>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: '700', letterSpacing: -0.2, color: paleta.texto }}>{titulo}</Text>
        <Feather name="chevron-right" size={22} color={paleta.texto} />
      </TouchableOpacity>
    );
  }
  const m = columnas === 3 ? { alto: 236, radio: 54, circulo: 54, icono: 26, texto: 25, vertical: 24, lateral: 30, pill: 12 } : columnas === 2 ? { alto: 260, radio: 58, circulo: 60, icono: 28, texto: 28, vertical: 26, lateral: 32, pill: 13 } : { alto: 120, radio: 46, circulo: 44, icono: 22, texto: 19, vertical: 16, lateral: 20, pill: 11 };

  // La última tarjeta ocupa el espacio que queda libre en su fila
  let ancho = columnas === 3 ? '31.9%' : columnas === 2 ? '48.5%' : '100%';
  const resto = total % columnas;
  if (esUltima && columnas >= 2 && resto !== 0) {
    ancho = columnas - resto + 1 === columnas ? '100%' : '65.9%';
  }

  const circuloClaro = isDark ? 'rgba(255,255,255,0.50)' : '#FFFFFF';
  const pastillaFondo = isDark ? 'rgba(255,255,255,0.50)' : 'rgba(255,255,255,0.62)';

  return (
    <TouchableOpacity activeOpacity={0.85} accessibilityLabel={titulo} onPress={onPress} style={{ width: ancho, minHeight: m.alto, borderRadius: m.radio, backgroundColor: paleta.fondo, overflow: 'hidden', paddingVertical: m.vertical, paddingHorizontal: m.lateral, justifyContent: 'space-between' }}>
      <View style={{ pointerEvents: 'none', position: 'absolute', right: -m.alto * 0.275, top: -m.alto * 0.35, width: m.alto * 1.25, height: m.alto * 1.25, borderRadius: 999, backgroundColor: isDark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.30)' }} />
      <View style={{ pointerEvents: 'none', position: 'absolute', right: m.alto * 0.55, bottom: -m.alto * 0.425, width: m.alto * 0.85, height: m.alto * 0.85, borderRadius: 999, backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.18)' }} />
      <View style={{ width: m.circulo, height: m.circulo, borderRadius: m.circulo / 2, backgroundColor: circuloClaro, alignItems: 'center', justifyContent: 'center' }}>{icono === 'cena' ? <IconoCena size={m.icono} color={paleta.texto} /> : icono === 'olas' ? <IconoOlas size={m.icono} color={paleta.texto} /> : <Feather name={icono} size={m.icono} color={paleta.texto} />}</View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: m.texto, fontWeight: '700', letterSpacing: -0.2, color: paleta.texto }}>{titulo}</Text>
          {subtitulo ? <Text style={{ fontSize: Math.round(m.texto * 0.68), fontWeight: '500', marginTop: 2, color: paleta.texto }}>{subtitulo}</Text> : null}
          {detalle ? <Text style={{ fontSize: Math.round(m.texto * 0.62), fontWeight: '600', marginTop: 5, color: paleta.texto }}>{detalle}</Text> : null}
        </View>
        {(pronto || etiqueta) && (
          <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: pastillaFondo }}>
            <Text style={{ fontSize: m.pill, fontWeight: '700', color: paleta.texto }}>{etiqueta || 'Pronto'}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

// Botón pequeño en forma de pastilla, con el mismo estilo que «Tomar lista».
// Sin onPress se muestra como etiqueta (por ejemplo, el nombre del coordinador).
const BotonChico = ({ icono, texto, onPress, categoria, isDark, neutro, peligro, lleno }) => {
  const colors = getColors(isDark);
  const tonos = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const p = peligro ? (isDark ? { fondo: '#D9A3A3', texto: '#4A1515' } : { fondo: '#F2CFCF', texto: '#7A2E2E' }) : tonos[categoria] || tonos['Clases de niños'];
  const color = neutro ? colors.textSub : p.texto;
  const Contenedor = onPress ? TouchableOpacity : View;
  return (
        <Contenedor onPress={onPress} style={{ alignSelf: lleno ? 'stretch' : 'flex-start', justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 999, backgroundColor: neutro ? colors.cardBg : p.fondo, borderWidth: neutro ? 1 : 0, borderColor: colors.cardBorder }}>
      <Feather name={icono} size={18} color={color} />
      <Text style={{ color, fontWeight: '700', fontSize: 14 }}>{texto}</Text>
    </Contenedor>
  );
};

// Tarjeta para listas (temario y clases): mismo estilo redondeado que las del menú
const TarjetaLista = ({ icono, numero, titulo, subtitulo, detalle, asignado, etiqueta, categoria, isDark, ancho, onPress }) => {
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria] || PALETA_MENU[isDark ? 'oscuro' : 'claro']['Niños'];
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={{ width: ancho || '100%', borderRadius: 38, backgroundColor: paleta.fondo, overflow: 'hidden', paddingVertical: 18, paddingHorizontal: 22, marginBottom: 14 }}>
      <View style={{ pointerEvents: 'none', position: 'absolute', right: -50, top: -60, width: 160, height: 160, borderRadius: 999, backgroundColor: isDark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.30)' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: isDark ? 'rgba(255,255,255,0.50)' : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>{numero ? <Text style={{ fontSize: 20, fontWeight: '800', color: paleta.texto }}>{numero}</Text> : <Feather name={icono} size={22} color={paleta.texto} />}</View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', letterSpacing: -0.2, color: paleta.texto }}>{titulo}</Text>
          {subtitulo || etiqueta ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 3 }}>
              {subtitulo ? <Text style={{ fontSize: 13, fontWeight: '500', color: paleta.texto }}>{subtitulo}</Text> : null}
              {etiqueta ? (
                <View style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.70)', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: paleta.texto }}>{etiqueta}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
          {detalle ? <Text style={{ fontSize: 12.5, fontStyle: 'italic', marginTop: 3, color: paleta.texto }}>{detalle}</Text> : null}
          {asignado ? <Text style={{ fontSize: 12.5, fontWeight: '600', marginTop: 5, color: paleta.texto }}>{asignado}</Text> : null}
        </View>
        <Feather name="chevron-right" size={22} color={paleta.texto} />
      </View>
    </TouchableOpacity>
  );
};

// Botón para elegir un archivo CSV (reemplaza al botón nativo del navegador)
// Categorías del panel de administración (cada una abre su propia pantalla)
const SECCIONES_ADMIN = {
  usuarios: { titulo: 'Usuarios', subtitulo: 'Altas, cambios y administradores', categoria: 'Usuarios', icono: 'users' },
  predicaciones: { titulo: 'Predicaciones', subtitulo: 'Subir y corregir el rol', categoria: 'Predicaciones', icono: 'calendar' },
    clases: { titulo: 'Clases de niños', subtitulo: 'Clases, asistencia y coritos', categoria: 'Clases de niños', icono: 'smile' },
  peticiones: { titulo: 'Peticiones', subtitulo: 'Resumen de peticiones de oración', categoria: 'Petición', icono: 'heart' },
  jovenes: { titulo: 'Jóvenes', subtitulo: 'Resumen de asistencia y lista de jóvenes', categoria: 'Jóvenes', icono: 'user-check' },
  anexo: { titulo: 'Anexo', subtitulo: 'Rol de los centros de rehabilitación', categoria: 'Anexo', icono: 'map-pin' },
  bautismos: { titulo: 'Bautismos', subtitulo: 'Registro y resumen de bautismos', categoria: 'Bautismos', icono: 'olas' },
  respaldo: { titulo: 'Respaldo', subtitulo: 'Descargar toda la información en Excel', categoria: 'Respaldo', icono: 'download' },
};

// Opción plegable del panel de administración: se abre al tocarla y se cierra al tocarla otra vez
const OpcionAdmin = ({ id, titulo, subtitulo, icono, abierta, onAlternar, onPress, categoria, isDark, children }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria];
  return (
    <View style={{ backgroundColor: abierta ? p.fondo + (isDark ? '26' : '40') : colors.cardBg, borderWidth: 1.5, borderColor: abierta ? p.fondo : colors.cardBorder, borderRadius: 28, marginBottom: 12, overflow: 'hidden' }}>
      <TouchableOpacity activeOpacity={0.8} onPress={() => (onPress ? onPress() : onAlternar(id))} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: p.fondo, alignItems: 'center', justifyContent: 'center' }}>
          {icono === 'olas' ? <IconoOlas size={20} color={p.texto} /> : <Feather name={icono} size={19} color={p.texto} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textMain }}>{titulo}</Text>
          {subtitulo ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>{subtitulo}</Text> : null}
        </View>
        <Feather name={onPress ? 'chevron-right' : abierta ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSub} />
      </TouchableOpacity>
      {abierta ? <View style={{ paddingHorizontal: 18, paddingBottom: 18, paddingTop: 4 }}>{children}</View> : null}
    </View>
  );
};

const SelectorArchivo = ({ onArchivo, isDark, etiqueta }) => {
  const colors = getColors(isDark);
  const inputRef = useRef(null);
  const [nombre, setNombre] = useState('');
  if (Platform.OS !== 'web') return null;
  return (
    <View style={{ marginBottom: 15 }}>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        style={{ display: 'none' }}
        onChange={(e) => {
          const archivo = e.target.files[0];
          setNombre(archivo ? archivo.name : '');
          onArchivo(e);
          e.target.value = '';
        }}
      />
      <TouchableOpacity onPress={() => inputRef.current && inputRef.current.click()} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textSub, backgroundColor: colors.cardBg }}>
        <Feather name="upload" size={20} color={colors.textSub} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textMain, fontWeight: '700', fontSize: 14 }}>{nombre || etiqueta || 'Elegir archivo CSV'}</Text>
          <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 2 }}>{nombre ? 'Toca para elegir otro archivo' : 'Formato .csv'}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

// ---- CORITOS: audios en Supabase Storage (carpeta "coritos"), letra opcional y reproductor ----
const urlCorito = (archivo) => supabase.storage.from('coritos').getPublicUrl(archivo).data.publicUrl;
const sinAcentos = (t) =>
  (t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const formatoTiempo = (s) => {
  const n = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};

// Reproduce un corito a la vez y se detiene solo al salir de la pantalla
const useReproductor = () => {
  const audioRef = useRef(null);
  const listaRef = useRef([]);
  const actualRef = useRef(null);
  const [actual, setActual] = useState(null);
  const [sonando, setSonando] = useState(false);
  const [tiempo, setTiempo] = useState({ pos: 0, dur: 0 });
  const detener = () => {
    if (audioRef.current) audioRef.current.pause();
    setSonando(false);
  };
  useFocusEffect(React.useCallback(() => () => detener(), []));
  useEffect(
    () => () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    },
    [],
  );
  const tocar = (corito, lista) => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !corito) return;
    if (lista) listaRef.current = lista;
    if (!audioRef.current) {
      const a = new window.Audio();
      a.preload = 'metadata';
      const medir = () => setTiempo({ pos: a.currentTime || 0, dur: isFinite(a.duration) ? a.duration : 0 });
      a.addEventListener('timeupdate', medir);
      a.addEventListener('loadedmetadata', medir);
      a.addEventListener('play', () => setSonando(true));
      a.addEventListener('pause', () => setSonando(false));
      a.addEventListener('ended', () => pasar(1));
      audioRef.current = a;
    }
    const a = audioRef.current;
    if (actualRef.current && actualRef.current.id === corito.id) {
      if (a.paused) a.play().catch(() => {});
      else a.pause();
      return;
    }
    actualRef.current = corito;
    setActual(corito);
    setTiempo({ pos: 0, dur: 0 });
    a.src = urlCorito(corito.archivo);
    a.play().catch(() => {});
  };
  const pasar = (paso) => {
    const lista = listaRef.current || [];
    const i = lista.findIndex((c) => actualRef.current && c.id === actualRef.current.id);
    const siguiente = lista[i + paso];
    if (siguiente) tocar(siguiente);
    else detener();
  };
  const buscar = (proporcion) => {
    const a = audioRef.current;
    if (a && isFinite(a.duration)) a.currentTime = Math.min(Math.max(proporcion, 0), 1) * a.duration;
  };
  const quitarSiEs = (corito) => {
    if (actualRef.current && corito && actualRef.current.id === corito.id) {
      detener();
      actualRef.current = null;
      setActual(null);
    }
  };
  return { actual, sonando, tiempo, tocar, pasar, buscar, quitarSiEs };
};

// Un corito en la lista: tocar para escuchar y, si tiene, ver la letra
const FilaCorito = ({ corito, rep, lista, onLetra, isDark }) => {
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Coritos'];
  const activo = rep.actual && rep.actual.id === corito.id;
  const resalte = isDark ? paleta.fondo : paleta.texto;
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={() => rep.tocar(corito, lista)} accessibilityLabel={`Escuchar ${corito.titulo}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: activo ? paleta.fondo + (isDark ? '40' : '66') : colors.cardBg, borderWidth: 1, borderColor: activo ? paleta.fondo : colors.cardBorder, borderRadius: 20, paddingVertical: 10, paddingLeft: 10, paddingRight: 14, marginBottom: 8 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: paleta.fondo, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={activo && rep.sonando ? 'volume-2' : 'music'} size={18} color={paleta.texto} />
      </View>
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: colors.textMain }} numberOfLines={2}>
        {corito.titulo}
      </Text>
      {corito.letra ? (
        <TouchableOpacity onPress={() => onLetra(corito)} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: activo ? resalte : colors.cardBorder }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: activo ? resalte : colors.textSub }}>Letra</Text>
        </TouchableOpacity>
      ) : null}
      <Feather name={activo && rep.sonando ? 'pause' : 'play'} size={18} color={activo ? resalte : colors.textSub} />
    </TouchableOpacity>
  );
};

// Reproductor de abajo: sin nada sonando muestra «Reproducir todo»; sonando, el mini reproductor
const BarraReproductor = ({ rep, isDark, lista, onLetra }) => {
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Coritos'];
  const [anchoBarra, setAnchoBarra] = useState(1);
  if (!rep.actual) {
    if (!lista || lista.length === 0) return null;
    return (
      <TouchableOpacity onPress={() => rep.tocar(lista[0], lista)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: paleta.fondo, borderRadius: 999, paddingVertical: 14 }}>
        <Feather name="play" size={18} color={paleta.texto} />
        <Text style={{ fontSize: 15, fontWeight: '700', color: paleta.texto }}>Reproducir todo</Text>
      </TouchableOpacity>
    );
  }
  const avance = rep.tiempo.dur > 0 ? rep.tiempo.pos / rep.tiempo.dur : 0;
  return (
    <View style={{ backgroundColor: paleta.fondo, borderRadius: 28, paddingVertical: 12, paddingHorizontal: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Feather name="music" size={18} color={paleta.texto} />
        <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: paleta.texto }} numberOfLines={1}>
          {rep.actual.titulo}
        </Text>
        {rep.actual.letra && onLetra ? (
          <TouchableOpacity onPress={() => onLetra(rep.actual)} style={{ padding: 6 }} accessibilityLabel="Ver letra">
            <Feather name="file-text" size={18} color={paleta.texto} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={() => rep.pasar(-1)} style={{ padding: 6 }} accessibilityLabel="Anterior">
          <Feather name="skip-back" size={18} color={paleta.texto} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => rep.tocar(rep.actual)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={rep.sonando ? 'Pausa' : 'Reproducir'}>
          <Feather name={rep.sonando ? 'pause' : 'play'} size={18} color={paleta.texto} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => rep.pasar(1)} style={{ padding: 6 }} accessibilityLabel="Siguiente">
          <Feather name="skip-forward" size={18} color={paleta.texto} />
        </TouchableOpacity>
      </View>
      <TouchableOpacity activeOpacity={1} onLayout={(e) => setAnchoBarra(e.nativeEvent.layout.width || 1)} onPress={(e) => rep.buscar(e.nativeEvent.locationX / anchoBarra)} style={{ paddingVertical: 8, marginTop: 4 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: isDark ? 'rgba(0,0,0,0.20)' : 'rgba(255,255,255,0.55)' }}>
          <View style={{ width: `${Math.round(avance * 100)}%`, height: 6, borderRadius: 3, backgroundColor: paleta.texto }} />
        </View>
      </TouchableOpacity>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 11, color: paleta.texto }}>{formatoTiempo(rep.tiempo.pos)}</Text>
        <Text style={{ fontSize: 11, color: paleta.texto }}>{formatoTiempo(rep.tiempo.dur)}</Text>
      </View>
    </View>
  );
};

// Ventana emergente con la letra
const ModalLetra = ({ corito, onCerrar, isDark }) => {
  const colors = getColors(isDark);
  return (
    <Modal visible={!!corito} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.modalOverlay, { justifyContent: 'flex-start', paddingTop: 40 }]}>
        <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder, maxHeight: '86%', width: '90%', maxWidth: 520 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={[styles.title, { color: colors.textMain, flex: 1 }]} numberOfLines={2}>
              {corito ? corito.titulo : ''}
            </Text>
            <TouchableOpacity onPress={onCerrar} accessibilityLabel="Cerrar" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }}>
              <Feather name="x" size={22} color={colors.textSub} />
            </TouchableOpacity>
          </View>
          <ScrollView>
            <Text style={{ fontSize: 16, lineHeight: 26, color: colors.textMain }}>{corito ? corito.letra : ''}</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// Formulario para agregar un corito nuevo o corregir uno que ya existe (solo administradores)
const FormCorito = ({ corito, onGuardado, isDark }) => {
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Coritos'];
  const inputRef = useRef(null);
  const editando = !!corito;
  const [titulo, setTitulo] = useState(corito ? corito.titulo : '');
  const [letra, setLetra] = useState(corito ? corito.letra || '' : '');
  const [grupos, setGrupos] = useState(corito ? corito.grupos || [] : []);
  const [archivo, setArchivo] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const guardar = async () => {
    if (!titulo.trim()) return setMensaje('Escribe el título del corito.');
    if (!editando && !archivo) return setMensaje('Elige el archivo de audio.');
    if (archivo && archivo.size > 15 * 1024 * 1024) return setMensaje('El audio pesa más de 15 MB. Comprímelo antes de subirlo (MP3 a 64 o 96 kbps).');
    setGuardando(true);
    let ruta = editando ? corito.archivo : null;
    if (archivo) {
      setMensaje('Subiendo audio…');
      const extension = ((archivo.name || '').split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
      ruta = `${Date.now()}_${
        sinAcentos(titulo)
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 40) || 'corito'
      }.${extension}`;
      const { error: errorSubida } = await supabase.storage.from('coritos').upload(ruta, archivo, { contentType: archivo.type || 'audio/mpeg', upsert: false });
      if (errorSubida) {
        setGuardando(false);
        return setMensaje('No se pudo subir el audio: ' + errorSubida.message);
      }
    }
    const datos = { titulo: titulo.trim(), letra: letra.trim() || null, grupos, archivo: ruta };
    const { error } = editando ? await supabase.from('coritos').update(datos).eq('id', corito.id) : await supabase.from('coritos').insert([datos]);
    if (error) {
      if (archivo) await supabase.storage.from('coritos').remove([ruta]);
      setGuardando(false);
      return setMensaje('No se pudo guardar: ' + error.message);
    }
    // Si se cambió el audio, se borra el anterior para no ocupar espacio
    if (editando && archivo && corito.archivo) await supabase.storage.from('coritos').remove([corito.archivo]);
    setGuardando(false);
    setMensaje('');
    if (!editando) {
      setTitulo('');
      setLetra('');
      setGrupos([]);
      setArchivo(null);
    }
    if (onGuardado) onGuardado();
  };
  const estiloInput = { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 10 };
  return (
    <View>
      <TextInput style={[styles.input, estiloInput]} placeholder="Título del corito" placeholderTextColor={colors.textSub} value={titulo} onChangeText={setTitulo} />
      <TextInput style={[styles.input, estiloInput, { minHeight: 120, textAlignVertical: 'top' }]} placeholder="Letra (opcional)" placeholderTextColor={colors.textSub} value={letra} onChangeText={setLetra} multiline />
      {Platform.OS === 'web' ? (
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            setArchivo(e.target.files[0] || null);
            e.target.value = '';
          }}
        />
      ) : null}
      <TouchableOpacity onPress={() => inputRef.current && inputRef.current.click()} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textSub, backgroundColor: colors.cardBg, marginBottom: 10 }}>
        <Feather name="music" size={20} color={colors.textSub} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textMain, fontWeight: '700', fontSize: 14 }}>{archivo ? archivo.name : editando ? 'Cambiar audio (opcional)' : 'Elegir audio'}</Text>
          <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 2 }}>{archivo ? `${(archivo.size / 1024 / 1024).toFixed(1)} MB • toca para cambiarlo` : editando ? 'Si no eliges otro, se queda el audio actual' : 'MP3 recomendado, de preferencia menos de 2 MB'}</Text>
        </View>
      </TouchableOpacity>
      {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 6 }}>{mensaje}</Text> : null}
      <TouchableOpacity onPress={guardar} disabled={guardando} style={[styles.primaryButton, { backgroundColor: isDark ? paleta.fondo : paleta.texto, opacity: guardando ? 0.6 : 1 }]}>
        {guardando ? <ActivityIndicator color={isDark ? paleta.texto : '#FFFFFF'} /> : <Text style={[styles.primaryButtonText, { color: isDark ? paleta.texto : '#FFFFFF' }]}>{editando ? 'Guardar cambios' : 'Guardar corito'}</Text>}
      </TouchableOpacity>
    </View>
  );
};

// Lista de coritos para el administrador: buscar, corregir o borrar
// Niños (solo administradores): buscar, corregir nombre y grupo, juntar repetidos o borrar
const ListaNinosAdmin = ({ isDark }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Clases de niños'];
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState([]);
  const [asistencias, setAsistencias] = useState({});
  const [abierto, setAbierto] = useState(null);
  const [nombre, setNombre] = useState('');
  const [grupo, setGrupo] = useState('');
  const [modo, setModo] = useState('editar'); // 'editar' o 'juntar'
  const [textoOtro, setTextoOtro] = useState('');
  const [otros, setOtros] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });
  const cerrarAlerta = () => setAlerta((a) => ({ ...a, visible: false }));
  const campo = [styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 0 }];

  const contar = async (lista) => {
    if (!lista.length) return;
    const { data } = await supabase.from('asistencia_clases').select('nino_id').in('nino_id', lista.map((n) => n.id));
    const cuenta = {};
    (data || []).forEach((a) => (cuenta[a.nino_id] = (cuenta[a.nino_id] || 0) + 1));
    setAsistencias((prev) => ({ ...prev, ...Object.fromEntries(lista.map((n) => [n.id, cuenta[n.id] || 0])) }));
  };
  const buscar = async (t) => {
    if (t.trim().length < 2) return setResultados([]);
    const { data } = await supabase.rpc('buscar_ninos', { p_texto: t.trim(), p_exacto: false });
    setResultados(data || []);
    contar(data || []);
  };
  useEffect(() => {
    const espera = setTimeout(() => buscar(texto), 250);
    return () => clearTimeout(espera);
  }, [texto]);
  useEffect(() => {
    if (modo !== 'juntar' || textoOtro.trim().length < 2) return setOtros([]);
    const espera = setTimeout(async () => {
      const { data } = await supabase.rpc('buscar_ninos', { p_texto: textoOtro.trim(), p_exacto: false });
      const lista = (data || []).filter((n) => !abierto || n.id !== abierto.id);
      setOtros(lista);
      contar(lista);
    }, 250);
    return () => clearTimeout(espera);
  }, [textoOtro, modo]);

  const abrir = (n) => {
    if (abierto && abierto.id === n.id) return setAbierto(null);
    setAbierto(n);
    setNombre(n.nombre_completo || '');
    setGrupo(n.grupo || '');
    setModo('editar');
    setTextoOtro('');
    setMensaje('');
  };
  const guardar = async () => {
    const limpio = nombrePropio(nombre);
    if (limpio.length < 3) return setMensaje('Escribe el nombre completo.');
    if (!nombreValido(limpio)) return setMensaje(AVISO_NOMBRE);
    const { data: iguales } = await supabase.rpc('buscar_ninos', { p_texto: limpio, p_exacto: true });
    const otro = (iguales || []).find((x) => x.id !== abierto.id);
    if (otro) return setMensaje(`Ya existe "${otro.nombre_completo}" (${otro.grupo || 'sin grupo'}). Si es el mismo niño, usa «Juntar con otro».`);
    setGuardando(true);
    const { error } = await supabase.from('ninos').update({ nombre_completo: limpio, grupo: grupo || null }).eq('id', abierto.id);
    setGuardando(false);
    if (error) return setMensaje('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    setAbierto(null);
    buscar(texto);
  };
  const juntar = (queda, quita) =>
    setAlerta({
      visible: true,
      titulo: 'Juntar niños',
      mensaje: `Se queda «${queda.nombre_completo}» y se borra «${quita.nombre_completo}». Su asistencia (${asistencias[quita.id] || 0}) pasa al que se queda. ¿Continuar?`,
      textoConfirmar: 'Sí, juntar',
      onCancelar: cerrarAlerta,
      isDark,
      onConfirmar: async () => {
        cerrarAlerta();
        const { data: motivo, error } = await supabase.rpc('juntar_ninos', { p_queda: queda.id, p_quita: quita.id });
        if (error || motivo) return setMensaje(motivo || 'No se pudo juntar. Revisa tu conexión e intenta de nuevo.');
        setAbierto(null);
        setTexto(queda.nombre_completo);
        buscar(queda.nombre_completo);
      },
    });
  const borrar = (n) =>
    setAlerta({
      visible: true,
      titulo: 'Borrar niño',
      mensaje: `¿Borrar a «${n.nombre_completo}»?`,
      textoConfirmar: 'Sí, borrar',
      onCancelar: cerrarAlerta,
      isDark,
      onConfirmar: async () => {
        cerrarAlerta();
        const { error } = await supabase.from('ninos').delete().eq('id', n.id);
        if (error) return setMensaje('No se pudo borrar.');
        setAbierto(null);
        buscar(texto);
      },
    });
  const pildora = (activa) => ({ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: activa ? p.fondo : colors.cardBorder, backgroundColor: activa ? p.fondo : 'transparent' });

  return (
    <View>
      <TextInput style={campo} value={texto} onChangeText={setTexto} placeholder="Buscar niño por nombre…" placeholderTextColor={colors.textSub} />
      {texto.trim().length >= 2 && resultados.length === 0 ? <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 10 }}>No encontré a nadie con ese nombre.</Text> : null}
      {resultados.map((n) => {
        const abiertoAqui = abierto && abierto.id === n.id;
        const total = asistencias[n.id];
        return (
          <View key={n.id} style={{ marginTop: 10, borderRadius: 20, borderWidth: 1, borderColor: abiertoAqui ? p.fondo : colors.cardBorder, backgroundColor: colors.cardBg, overflow: 'hidden' }}>
            <TouchableOpacity onPress={() => abrir(n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain }}>{ponerMayusculas(n.nombre_completo)}</Text>
                <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>
                  {n.grupo || 'Sin grupo'}
                  {total !== undefined ? ` · ${total} asistencia${total === 1 ? '' : 's'}` : ''}
                </Text>
              </View>
              <Feather name={abiertoAqui ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSub} />
            </TouchableOpacity>
            {abiertoAqui ? (
              <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                  {[
                    { valor: 'editar', texto: 'Editar' },
                    { valor: 'juntar', texto: 'Juntar con otro' },
                  ].map((o) => (
                    <TouchableOpacity key={o.valor} onPress={() => setModo(o.valor)} style={pildora(modo === o.valor)}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: modo === o.valor ? p.texto : colors.textSub }}>{o.texto}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {modo === 'editar' ? (
                  <>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: 6 }}>Nombre completo</Text>
                    <TextInput style={campo} value={nombre} onChangeText={setNombre} placeholderTextColor={colors.textSub} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, marginTop: 12, marginBottom: 6 }}>Grupo</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {ORDEN_GRUPOS.map((g) => (
                        <TouchableOpacity key={g} onPress={() => setGrupo(g)} style={pildora(grupo === g)}>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: grupo === g ? p.texto : colors.textSub }}>{g}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                      <TouchableOpacity onPress={guardar} disabled={guardando} style={{ flexGrow: 1, height: 46, borderRadius: 999, backgroundColor: p.fondo, alignItems: 'center', justifyContent: 'center' }}>
                        {guardando ? <ActivityIndicator color={p.texto} /> : <Text style={{ fontSize: 14.5, fontWeight: '800', color: p.texto }}>Guardar</Text>}
                      </TouchableOpacity>
                      {total === 0 ? (
                        <TouchableOpacity onPress={() => borrar(n)} style={{ height: 46, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: '#E0806A', alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#E0806A' }}>Borrar</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {total > 0 ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 8 }}>Tiene asistencia registrada, por eso no se puede borrar. Si está repetido, usa «Juntar con otro».</Text> : null}
                  </>
                ) : (
                  <>
                    <Text style={{ fontSize: 13, color: colors.textSub, marginBottom: 8 }}>Busca el otro registro del mismo niño y elige cuál nombre se queda.</Text>
                    <TextInput style={campo} value={textoOtro} onChangeText={setTextoOtro} placeholder="Buscar el otro registro…" placeholderTextColor={colors.textSub} />
                    {otros.map((o) => (
                      <View key={o.id} style={{ marginTop: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.cardBorder }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textMain }}>{ponerMayusculas(o.nombre_completo)}</Text>
                        <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>
                          {o.grupo || 'Sin grupo'}
                          {asistencias[o.id] !== undefined ? ` · ${asistencias[o.id]} asistencia${asistencias[o.id] === 1 ? '' : 's'}` : ''}
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                          <TouchableOpacity onPress={() => juntar(n, o)} style={pildora(false)}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textMain }}>Se queda «{ponerMayusculas(n.nombre_completo)}»</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => juntar(o, n)} style={pildora(false)}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textMain }}>Se queda «{ponerMayusculas(o.nombre_completo)}»</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </>
                )}
                {mensaje ? <Text style={{ fontSize: 13, color: '#E0806A', marginTop: 10 }}>{mensaje}</Text> : null}
              </View>
            ) : null}
          </View>
        );
      })}
      <AlertaPersonalizada {...alerta} />
    </View>
  );
};

const ListaCoritosAdmin = ({ isDark }) => {
  const colors = getColors(isDark);
  const [coritos, setCoritos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [editando, setEditando] = useState(null);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const cerrarAlerta = () => setAlerta({ ...alerta, visible: false });
  const cargar = async () => {
    const { data } = await supabase.from('coritos').select('*').order('titulo', { ascending: true });
    setCoritos(data || []);
    setCargando(false);
  };
  useEffect(() => {
    cargar();
  }, []);
  const visibles = coritos.filter((c) => sinAcentos(c.titulo).includes(sinAcentos(busqueda)));
  const borrar = (c) =>
    setAlerta({
      visible: true,
      titulo: 'Borrar corito',
      mensaje: `¿Borrar "${c.titulo}"? También se quitará de las clases donde esté.`,
      textoConfirmar: 'Sí, borrar',
      onCancelar: cerrarAlerta,
      isDark,
      onConfirmar: async () => {
        cerrarAlerta();
        const { error } = await supabase.from('coritos').delete().eq('id', c.id);
        if (!error) await supabase.storage.from('coritos').remove([c.archivo]);
        cargar();
      },
    });
  return (
    <View>
      <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 12 }]} placeholder="Buscar corito" placeholderTextColor={colors.textSub} value={busqueda} onChangeText={setBusqueda} />
      {cargando ? (
        <ActivityIndicator color={colors.textSub} />
      ) : visibles.length === 0 ? (
        <Text style={{ color: colors.textSub, fontSize: 14 }}>{coritos.length === 0 ? 'Todavía no hay coritos.' : 'Sin resultados.'}</Text>
      ) : (
        visibles.map((c) => (
          <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 20, paddingVertical: 10, paddingLeft: 16, paddingRight: 10, marginBottom: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain }} numberOfLines={2}>
                {c.titulo}
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>{c.letra ? 'Con letra' : 'Sin letra'}</Text>
            </View>
            <TouchableOpacity style={styles.actionBtnGray} onPress={() => setEditando(c)} accessibilityLabel="Editar corito">
              <Feather name="edit-2" size={18} color={colors.textSub} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtnRed} onPress={() => borrar(c)} accessibilityLabel="Borrar corito">
              <Feather name="trash-2" size={18} color="#FFB7A1" />
            </TouchableOpacity>
          </View>
        ))
      )}
      <Modal visible={!!editando} transparent animationType="fade" onRequestClose={() => setEditando(null)}>
        <View style={[styles.modalOverlay, { justifyContent: 'flex-start', paddingTop: 40 }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder, maxHeight: '90%', width: '90%', maxWidth: 520 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={[styles.title, { color: colors.textMain }]}>Editar corito</Text>
              <TouchableOpacity onPress={() => setEditando(null)} style={{ padding: 6 }}>
                <Feather name="x" size={22} color={colors.textSub} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {editando ? (
                <FormCorito
                  key={editando.id}
                  corito={editando}
                  isDark={isDark}
                  onGuardado={() => {
                    setEditando(null);
                    cargar();
                  }}
                />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <AlertaPersonalizada {...alerta} />
    </View>
  );
};

// ---- CONTENIDO DE CLASES: se sube el Word (contenido) y el PDF (actividad para imprimir) ----
// Nombre de los archivos: clase_mes_año_grupo y una letra. Ej. 1_01_27_4_6C.docx (contenido) y 1_01_27_4_6A.pdf (actividad)
const CODIGOS_GRUPO = { '4_6': 'Niños', '7_9': 'Pre adolescentes', '10_12': 'Adolescentes' };
// Títulos que trae el Word, en el orden de la clase
const SECCIONES_CLASE = [
  { clave: 'objetivo', titulo: 'Objetivo para el maestro', patron: /^objetivo/ },
  { clave: 'puntos', titulo: 'Puntos clave', patron: /^puntos clave/ },
  { clave: 'palabras', titulo: 'Palabras para explicar', patron: /^palabras para explicar/ },
  { clave: 'oracion', titulo: 'Oración de inicio y cantos', patron: /^oracion de inicio/ },
  { clave: 'rompehielos', titulo: 'Bienvenida y rompehielos', patron: /^bienvenida/ },
  { clave: 'introduccion', titulo: 'Introducción', patron: /^introduccion/ },
  { clave: 'historia', titulo: 'Historia bíblica', patron: /^historia biblica/ },
  { clave: 'resaltar', titulo: 'Puntos a resaltar', patron: /^puntos a resaltar/ },
  { clave: 'ofrenda', titulo: 'Espacio para ofrendar', patron: /^espacio para ofrendar/ },
  { clave: 'actividades', titulo: 'Versículo y actividades', patron: /^versiculo y actividades/ },
  { clave: 'cierre', titulo: 'Cierre y oración final', patron: /^cierre/ },
];

// Un .docx es un .zip: aquí se abre con lo que ya trae el navegador, sin instalar nada
const leerZip = async (buffer) => {
  const datos = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decodificar = new TextDecoder();
  let fin = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (datos.getUint32(i, true) === 0x06054b50) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new Error('El archivo no parece un Word (.docx).');
  const total = datos.getUint16(fin + 10, true);
  let p = datos.getUint32(fin + 16, true);
  const archivos = {};
  for (let n = 0; n < total && datos.getUint32(p, true) === 0x02014b50; n++) {
    const largoNombre = datos.getUint16(p + 28, true);
    const nombre = decodificar.decode(bytes.subarray(p + 46, p + 46 + largoNombre));
    archivos[nombre] = { metodo: datos.getUint16(p + 10, true), tamano: datos.getUint32(p + 20, true), inicio: datos.getUint32(p + 42, true) };
    p += 46 + largoNombre + datos.getUint16(p + 30, true) + datos.getUint16(p + 32, true);
  }
  const leer = async (nombre, binario) => {
    const a = archivos[nombre];
    if (!a) return null;
    const desde = a.inicio + 30 + datos.getUint16(a.inicio + 26, true) + datos.getUint16(a.inicio + 28, true);
    const crudo = bytes.subarray(desde, desde + a.tamano);
    let respuesta;
    if (a.metodo === 0) respuesta = new Response(crudo);
    else {
      if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no puede leer archivos Word. Usa Chrome o Safari actualizados.');
      respuesta = new Response(new Blob([crudo]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
    }
    return binario ? await respuesta.blob() : await respuesta.text();
  };
  return { nombres: Object.keys(archivos), leer };
};

// Saca los párrafos del Word: su texto y si son viñetas (y de qué nivel). Las tablas se leen fila por fila, celda por celda.
const parrafosDelWord = (xml) => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parrafos = [];
  const DENTRO = ['w:pPr', 'w:numPr', 'w:r', 'w:hyperlink', 'w:smartTag', 'w:ins', 'w:sdt', 'w:sdtContent', 'w:fldSimple'];
  const leerParrafo = (p) => {
    const info = { texto: '', lista: false, nivel: 0 };
    const visitar = (n) => {
      Array.from(n.childNodes || []).forEach((h) => {
        if (h.nodeName === 'w:t') info.texto += h.textContent;
        else if (h.nodeName === 'w:tab') info.texto += ' ';
        else if (h.nodeName === 'w:br' || h.nodeName === 'w:cr') info.texto += '\n';
        else if (h.nodeName === 'w:numPr') {
          info.lista = true;
          visitar(h);
        } else if (h.nodeName === 'w:ilvl') info.nivel = parseInt(h.getAttribute('w:val') || '0', 10) || 0;
        else if (DENTRO.includes(h.nodeName)) visitar(h);
      });
    };
    visitar(p);
    info.texto = info.texto
      .replace(/[ \u00a0]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .trim();
    return info;
  };
  // Tabla: cada fila con sus celdas (texto de la celda y cuántas columnas ocupa)
  const leerTabla = (tbl) =>
    Array.from(tbl.childNodes || [])
      .filter((tr) => tr.nodeName === 'w:tr')
      .map((tr) =>
        Array.from(tr.childNodes || [])
          .filter((tc) => tc.nodeName === 'w:tc')
          .map((tc) => {
            const lineas = [];
            Array.from(tc.getElementsByTagName('w:p')).forEach((p) => {
              const info = leerParrafo(p);
              if (info.texto) lineas.push(info.lista ? `${info.nivel > 0 ? '    ◦ ' : '• '}${info.texto}` : info.texto);
            });
            const span = tc.getElementsByTagName('w:gridSpan')[0];
            return { texto: lineas.join('\n'), span: (span && parseInt(span.getAttribute('w:val') || '1', 10)) || 1 };
          }),
      )
      .filter((fila) => fila.some((c) => c.texto));
  const fotosDe = (nodo) =>
    Array.from(nodo.getElementsByTagName('a:blip'))
      .map((b) => b.getAttribute('r:embed'))
      .filter(Boolean);
  const recorrer = (nodo) => {
    Array.from(nodo.childNodes || []).forEach((h) => {
      if (h.nodeName === 'w:p') {
        const info = leerParrafo(h);
        if (info.texto) parrafos.push(info);
        fotosDe(h).forEach((id) => parrafos.push({ foto: id }));
      } else if (h.nodeName === 'w:tbl') {
        const filas = leerTabla(h);
        if (filas.length) parrafos.push({ tabla: filas });
        fotosDe(h).forEach((id) => parrafos.push({ foto: id }));
      } else if (h.childNodes && h.childNodes.length) recorrer(h);
    });
  };
  recorrer(doc.documentElement);
  return parrafos;
};

// Arma la clase en una hoja limpia y abre "Imprimir" del navegador (ahí se elige "Guardar como PDF").
// No se guarda ningún archivo: se usa el texto y las imágenes que ya están en la app.
const imprimirClase = async ({ clase, grupo, subtitulo }) => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const esc = (t) =>
    String(t ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const p = PALETA_MENU.claro[grupo] || PALETA_MENU.claro['Niños'];
  const tabla = (filas) => `<table>${filas.map((fila) => `<tr>${fila.map((c, j) => `<td colspan="${c.span || 1}"${j === 0 ? ' class="primera"' : ''}>${esc(c.texto)}</td>`).join('')}</tr>`).join('')}</table>`;
  const textoConTablas = (texto, tablas) =>
    String(texto || '')
      .split(/\[\[tabla:(\d+)\]\]/)
      .map((parte, i) => {
        if (i % 2 === 1) {
          const filas = (tablas || [])[parseInt(parte, 10)];
          return filas ? tabla(filas) : '';
        }
        const limpio = parte.replace(/^\n+|\n+$/g, '');
        return limpio ? `<p>${esc(limpio)}</p>` : '';
      })
      .join('');
  const secciones = (Array.isArray(clase.secciones) ? clase.secciones : [])
    .map(
      (s) => `<section>
        <h2>${esc(s.titulo)}${s.tiempo ? ` <span class="tiempo">${esc(s.tiempo)}</span>` : ''}</h2>
        ${textoConTablas(s.texto, s.tablas)}
        ${Array.isArray(s.imagenes) && s.imagenes.length ? `<div class="fotos">${s.imagenes.map((f) => `<img src="${esc(f.url)}" alt="">`).join('')}</div>` : ''}
      </section>`,
    )
    .join('');
  const html = `
    <div class="marca">INDUS APP</div>
    <h1>${esc(clase.titulo_clase)}</h1>
    <div class="sub">${esc(subtitulo)}</div>
    ${clase.texto_base ? `<div class="base">Base bíblica: ${esc(clase.texto_base)}</div>` : ''}
    <hr>
    ${secciones}`;
  const estilos = `
    @media screen { #impresion-clase { display: none; } }
    @media print {
      @page { margin: 16mm 14mm; }
      html, body { position: static !important; overflow: visible !important; height: auto !important; background: #FFFFFF !important; }
      body > *:not(#impresion-clase) { display: none !important; }
      #impresion-clase { display: block; color: #2B2A27; font-family: Inter, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11.5pt; line-height: 1.5; }
      #impresion-clase .marca { font-size: 8.5pt; letter-spacing: 0.14em; color: #8A867E; font-weight: 700; }
      #impresion-clase h1 { font-size: 21pt; margin: 4pt 0 2pt; }
      #impresion-clase .sub { color: ${p.texto}; font-weight: 700; }
      #impresion-clase .base { color: #6B6862; margin-top: 2pt; }
      #impresion-clase hr { border: 0; border-top: 1px solid #DDD9D2; margin: 12pt 0; }
      #impresion-clase section { margin-bottom: 12pt; }
      #impresion-clase h2 { font-size: 12.5pt; text-transform: uppercase; letter-spacing: 0.04em; color: ${p.texto}; margin: 0 0 4pt; break-after: avoid; }
      #impresion-clase .tiempo { display: inline-block; font-size: 9pt; text-transform: none; letter-spacing: 0; background: ${p.fondo}; color: ${p.texto}; border-radius: 99px; padding: 1pt 8pt; margin-left: 6pt; vertical-align: middle; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      #impresion-clase p { margin: 0 0 6pt; white-space: pre-wrap; }
      #impresion-clase table { width: 100%; border-collapse: collapse; margin: 6pt 0 8pt; break-inside: auto; }
      #impresion-clase tr { break-inside: avoid; }
      #impresion-clase td { border: 1px solid #CFCBC3; padding: 5pt 7pt; vertical-align: top; white-space: pre-wrap; }
      #impresion-clase td.primera { font-weight: 700; background: ${p.fondo}55; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      #impresion-clase .fotos { display: flex; flex-wrap: wrap; gap: 8pt; margin-top: 6pt; }
      #impresion-clase .fotos img { width: calc(50% - 4pt); max-height: 9cm; object-fit: contain; break-inside: avoid; }
    }`;
  // Quita una hoja anterior si quedó de otra impresión
  document.getElementById('impresion-clase')?.remove();
  document.getElementById('impresion-clase-estilos')?.remove();
  const estilo = document.createElement('style');
  estilo.id = 'impresion-clase-estilos';
  estilo.textContent = estilos;
  const hoja = document.createElement('div');
  hoja.id = 'impresion-clase';
  hoja.innerHTML = html;
  document.head.appendChild(estilo);
  document.body.appendChild(hoja);
  // Espera a que carguen las imágenes (máximo 6 segundos)
  await Promise.race([
    Promise.all(
      [...hoja.querySelectorAll('img')].map((img) =>
        img.complete
          ? null
          : new Promise((r) => {
              img.addEventListener('load', r, { once: true });
              img.addEventListener('error', r, { once: true });
            }),
      ),
    ),
    new Promise((r) => setTimeout(r, 6000)),
  ]);
  const tituloAntes = document.title;
  document.title = `Clase ${clase.numero_clase || ''} - ${clase.titulo_clase || ''}`.replace(/[\\/:*?"<>|]/g, '');
  const limpiar = () => {
    document.title = tituloAntes;
    hoja.remove();
    estilo.remove();
    window.removeEventListener('afterprint', limpiar);
  };
  window.addEventListener('afterprint', limpiar);
  window.print();
};

// ---- PDF real de la clase (para iPhone, donde la app instalada no puede abrir «Imprimir») ----
const RUTA_PDFMAKE = 'https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/';
const cargarScript = (src) =>
  new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => mal(new Error('No se pudo cargar ' + src));
    document.head.appendChild(s);
  });
const cargarPdfMake = async () => {
  if (!window.pdfMake) await cargarScript(RUTA_PDFMAKE + 'pdfmake.min.js');
  if (!window.pdfMake.vfs || !window.pdfMake.vfs['Roboto-Regular.ttf']) await cargarScript(RUTA_PDFMAKE + 'vfs_fonts.js');
  return window.pdfMake;
};
const esIPhone = () => typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
// Mezcla un color con blanco (para el fondo suave de la primera columna de las tablas)
const aclarar = (hex, cuanto) => {
  const n = parseInt(String(hex).replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * cuanto));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
};
const aDataURL = async (url) => {
  try {
    const r = await fetch(url);
    const blob = await r.blob();
    return await new Promise((ok) => {
      const lector = new FileReader();
      lector.onload = () => ok(lector.result);
      lector.onerror = () => ok(null);
      lector.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
};
// Devuelve el archivo PDF de la clase
const crearPdfClase = async ({ clase, grupo, subtitulo }) => {
  const pdfMake = await cargarPdfMake();
  const p = PALETA_MENU.claro[grupo] || PALETA_MENU.claro['Niños'];
  const limpiar = (t) => String(t || '').replace(/[○◦●▪■□◘]/g, '•');
  const ancho = 532; // carta con márgenes de 40
  const tabla = (filas) => {
    const columnas = Math.max(...filas.map((f) => f.reduce((n, c) => n + (c.span || 1), 0)));
    const pesos = Array.from({ length: columnas }, () => 9);
    filas.forEach((fila) => {
      let col = 0;
      fila.forEach((c) => {
        if ((c.span || 1) === 1)
          pesos[col] = Math.max(
            pesos[col],
            Math.min(
              70,
              Math.max(
                0,
                ...String(c.texto || '')
                  .split('\n')
                  .map((l) => l.length),
              ),
            ),
          );
        col += c.span || 1;
      });
    });
    const total = pesos.reduce((a, b) => a + b, 0);
    const body = filas.map((fila) => {
      const celdas = [];
      fila.forEach((c, j) => {
        const span = c.span || 1;
        celdas.push({ text: limpiar(c.texto), colSpan: span > 1 ? span : undefined, bold: j === 0, fillColor: j === 0 ? aclarar(p.fondo, 0.55) : null });
        for (let k = 1; k < span; k++) celdas.push({});
      });
      while (celdas.length < columnas) celdas.push({});
      return celdas;
    });
    return { table: { widths: pesos.map((w) => (w / total) * (ancho - columnas * 10)), body }, layout: { hLineColor: '#CFCBC3', vLineColor: '#CFCBC3', paddingTop: () => 4, paddingBottom: () => 4 }, margin: [0, 4, 0, 8] };
  };
  const contenido = [
    { text: 'INDUS APP', fontSize: 8, bold: true, color: '#8A867E', characterSpacing: 1.5 },
    { text: limpiar(clase.titulo_clase), fontSize: 20, bold: true, margin: [0, 4, 0, 2] },
    { text: subtitulo, bold: true, color: p.texto },
  ];
  if (clase.texto_base) contenido.push({ text: `Base bíblica: ${limpiar(clase.texto_base)}`, color: '#6B6862', margin: [0, 2, 0, 0] });
  contenido.push({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: ancho, y2: 0, lineWidth: 0.6, lineColor: '#DDD9D2' }], margin: [0, 10, 0, 10] });
  for (const s of Array.isArray(clase.secciones) ? clase.secciones : []) {
    contenido.push({ text: [{ text: limpiar(s.titulo).toUpperCase(), bold: true, color: p.texto, fontSize: 11.5 }, ...(s.tiempo ? [{ text: '  ' }, { text: ` ${s.tiempo} `, fontSize: 8.5, bold: true, color: p.texto, background: p.fondo }] : [])], margin: [0, 6, 0, 4] });
    String(s.texto || '')
      .split(/\[\[tabla:(\d+)\]\]/)
      .forEach((parte, i) => {
        if (i % 2 === 1) {
          const filas = (s.tablas || [])[parseInt(parte, 10)];
          if (filas && filas.length) contenido.push(tabla(filas));
          return;
        }
        const texto = parte.replace(/^\n+|\n+$/g, '');
        if (texto) contenido.push({ text: limpiar(texto), margin: [0, 0, 0, 6] });
      });
    if (Array.isArray(s.imagenes) && s.imagenes.length) {
      const fotos = (await Promise.all(s.imagenes.map((f) => aDataURL(f.url)))).filter(Boolean);
      for (let i = 0; i < fotos.length; i += 2) contenido.push({ columns: fotos.slice(i, i + 2).map((img) => ({ image: img, fit: [258, 230] })), columnGap: 16, margin: [0, 4, 0, 8] });
    }
  }
  const definicion = { pageSize: 'LETTER', pageMargins: [40, 44, 40, 44], content: contenido, defaultStyle: { font: 'Roboto', fontSize: 10.5, lineHeight: 1.25, color: '#2B2A27' } };
  const blob = await new Promise((ok) => pdfMake.createPdf(definicion).getBlob(ok));
  const nombre = `Clase ${clase.numero_clase || ''} - ${clase.titulo_clase || 'clase'}`.replace(/[\\/:*?"<>|]/g, '').trim() + '.pdf';
  return new File([blob], nombre, { type: 'application/pdf' });
};
// Abre el menú de compartir del celular (Guardar en Archivos, imprimir, WhatsApp…); si no se puede, abre el PDF
const compartirArchivo = async (archivo) => {
  try {
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) return await navigator.share({ files: [archivo], title: archivo.name });
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(archivo);
  if (!window.open(url, '_blank')) window.location.href = url;
};

// Texto de una sección de la clase con sus tablas del Word en el lugar donde iban
const TextoConTablas = ({ texto, tablas, paleta, isDark, estiloTexto }) =>
  String(texto)
    .split(/\[\[tabla:(\d+)\]\]/)
    .map((parte, i) => {
      if (i % 2 === 1) {
        const filas = (tablas || [])[parseInt(parte, 10)];
        return filas ? <TablaClase key={i} filas={filas} paleta={paleta} isDark={isDark} /> : null;
      }
      const limpio = parte.replace(/^\n+|\n+$/g, '');
      return limpio ? (
        <Text key={i} style={estiloTexto}>
          {limpio}
        </Text>
      ) : null;
    });

// Tabla del Word: en PC y tablet como tabla; en celular cada fila es una tarjeta (para que se lea sin hacer zoom)
const TablaClase = ({ filas, paleta, isDark }) => {
  const colors = getColors(isDark);
  const { width } = useWindowDimensions();
  if (width < 700)
    return (
      <View style={{ marginVertical: 10, gap: 10 }}>
        {filas.map((fila, i) => {
          const conTexto = fila.filter((c) => c.texto);
          const cuerpo = conTexto.length > 1 ? conTexto[conTexto.length - 1] : null;
          const encabezado = (cuerpo ? conTexto.slice(0, -1) : conTexto).map((c) => c.texto.replace(/\n/g, ' ')).join(' · ');
          return (
            <View key={i} style={{ borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardBg, overflow: 'hidden' }}>
              <View style={{ backgroundColor: paleta.fondo, paddingVertical: 8, paddingHorizontal: 14 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: paleta.texto }}>{encabezado}</Text>
              </View>
              {cuerpo ? <Text style={{ fontSize: 16, lineHeight: 24, color: colors.textMain, paddingVertical: 10, paddingHorizontal: 14 }}>{cuerpo.texto}</Text> : null}
            </View>
          );
        })}
      </View>
    );
  // Ancho de cada columna según lo largo de su texto
  const columnas = Math.max(...filas.map((f) => f.reduce((n, c) => n + (c.span || 1), 0)));
  const pesos = Array.from({ length: columnas }, () => 9);
  filas.forEach((fila) => {
    let col = 0;
    fila.forEach((c) => {
      if ((c.span || 1) === 1) pesos[col] = Math.max(pesos[col], Math.min(70, Math.max(0, ...c.texto.split('\n').map((l) => l.length))));
      col += c.span || 1;
    });
  });
  return (
    <View style={{ marginVertical: 10, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.cardBg }}>
      {filas.map((fila, i) => {
        let col = 0;
        return (
          <View key={i} style={{ flexDirection: 'row', borderTopWidth: i ? 1 : 0, borderTopColor: colors.cardBorder }}>
            {fila.map((c, j) => {
              const span = c.span || 1;
              const flex = pesos.slice(col, col + span).reduce((a, b) => a + b, 0);
              col += span;
              return (
                <View key={j} style={{ flex, paddingVertical: 10, paddingHorizontal: 12, borderLeftWidth: j ? 1 : 0, borderLeftColor: colors.cardBorder, backgroundColor: j === 0 ? paleta.fondo + (isDark ? '40' : '59') : 'transparent', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 15, lineHeight: 22, color: colors.textMain, fontWeight: j === 0 ? '700' : '400' }}>{c.texto}</Text>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
};

// Convierte el Word en los datos de la clase: título, texto base y cada sección con su tiempo
const leerClaseDelWord = async (archivo) => {
  const zip = await leerZip(await archivo.arrayBuffer());
  const cuerpo = await zip.leer('word/document.xml');
  if (!cuerpo) throw new Error('El archivo no parece un Word (.docx).');
  const destinos = {};
  const rels = await zip.leer('word/_rels/document.xml.rels');
  if (rels)
    Array.from(new DOMParser().parseFromString(rels, 'application/xml').getElementsByTagName('Relationship')).forEach((r) => {
      destinos[r.getAttribute('Id')] = 'word/' + (r.getAttribute('Target') || '').replace(/^\.?\//, '');
    });
  const encabezado = [];
  for (const nombre of zip.nombres.filter((n) => /^word\/header\d*\.xml$/.test(n)).sort()) encabezado.push(...parrafosDelWord(await zip.leer(nombre)));
  // Encabezado: "Domingo 1 (3 de enero): La Creación" y "Texto base: Génesis 1:1 – 2:3"
  const lineasEnc = encabezado.filter((p) => p.texto).map((p) => p.texto);
  let numeroEnc = null;
  let titulo = '';
  let textoBase = '';
  lineasEnc.forEach((t, i) => {
    const d = t.match(/^domingo\s*(\d+)\s*(\([^)]*\))?\s*:?\s*(.*)$/i);
    if (d && !titulo) {
      numeroEnc = parseInt(d[1], 10);
      titulo = (d[3] || '').trim();
    }
    const b = t.match(/^texto base\s*:?\s*(.*)$/i);
    if (b && !textoBase) textoBase = (b[1] || '').trim() || (lineasEnc[i + 1] || '').trim();
  });
  // Cuerpo: se reparte en secciones según sus títulos
  const secciones = [];
  let actual = null;
  parrafosDelWord(cuerpo).forEach((p) => {
    if (p.foto) {
      const ruta = destinos[p.foto];
      if (actual && ruta && /\.(png|jpe?g|gif|bmp|webp)$/i.test(ruta)) actual.fotos.push(ruta);
      return;
    }
    if (p.tabla) {
      // En el texto queda una marca [[tabla:N]] para mostrar la tabla en ese lugar
      if (actual) {
        actual.tablas.push(p.tabla);
        actual.lineas.push(`[[tabla:${actual.tablas.length - 1}]]`);
      }
      return;
    }
    const limpio = sinAcentos(p.texto.replace(/^\d+[.)]\s*/, '')).trim();
    if (/^itinerario\s*:?$/.test(limpio)) return;
    const tipo = SECCIONES_CLASE.find((s) => s.patron.test(limpio));
    if (tipo && !secciones.some((s) => s.clave === tipo.clave)) {
      const tiempo = (p.texto.match(/\((\d+\s*min[a-z.]*)\)/i) || [])[1] || '';
      const sinTiempo = p.texto.replace(/\(\d+\s*min[a-z.]*\)/i, '');
      const dosPuntos = sinTiempo.indexOf(':');
      const resto = dosPuntos >= 0 ? sinTiempo.slice(dosPuntos + 1).trim() : '';
      actual = { clave: tipo.clave, titulo: tipo.titulo, tiempo: tiempo.replace(/\.$/, ''), lineas: resto && resto !== '.' ? [resto.charAt(0).toUpperCase() + resto.slice(1)] : [], fotos: [], tablas: [] };
      secciones.push(actual);
      return;
    }
    if (!actual) return;
    actual.lineas.push(p.lista ? `${p.nivel > 0 ? '    ◦ ' : '• '}${p.texto}` : p.texto);
  });
  if (secciones.length === 0) throw new Error('No encontré las secciones de la clase (Objetivo, Puntos clave, Itinerario…).');
  const tipoDe = (ruta) => (/\.png$/i.test(ruta) ? 'image/png' : /\.gif$/i.test(ruta) ? 'image/gif' : /\.webp$/i.test(ruta) ? 'image/webp' : /\.bmp$/i.test(ruta) ? 'image/bmp' : 'image/jpeg');
  for (const s of secciones)
    s.fotos = (
      await Promise.all(
        s.fotos.map(async (ruta) => {
          const b = await zip.leer(ruta, true);
          return b ? new Blob([b], { type: tipoDe(ruta) }) : null;
        }),
      )
    ).filter(Boolean);
  const listas = secciones.map((s) => ({ titulo: s.titulo, tiempo: s.tiempo, texto: s.lineas.join('\n').trim(), clave: s.clave, fotos: s.fotos, tablas: s.tablas }));
  // Versión en texto simple (las tablas, una fila por renglón) para los campos sueltos de la clase
  const textoPlano = (s) =>
    s.texto.replace(/\[\[tabla:(\d+)\]\]/g, (_, i) =>
      (s.tablas[i] || [])
        .map((fila) =>
          fila
            .map((c) => c.texto.replace(/\n/g, ' '))
            .filter(Boolean)
            .join(' · '),
        )
        .join('\n'),
    );
  const de = (clave) => {
    const s = listas.find((x) => x.clave === clave);
    return (s && textoPlano(s)) || null;
  };
  const actividades = de('actividades') || '';
  const lineaVersiculo = actividades.split('\n').find((l) => /^[•◦\s]*vers[ií]culo/i.test(l));
  return {
    numeroEnc,
    titulo,
    textoBase,
    totalFotos: listas.reduce((n, s) => n + s.fotos.length, 0),
    secciones: listas.map(({ titulo: t, tiempo, texto, fotos, tablas }) => ({ titulo: t, tiempo, texto, fotos, ...(tablas.length ? { tablas } : {}) })),
    campos: {
      objetivo: de('objetivo'),
      puntos_clave: de('puntos'),
      rompehielos: de('rompehielos'),
      introduccion: de('introduccion'),
      historia: de('historia'),
      puntos_resaltar: de('resaltar'),
      actividad_sugerida: actividades || null,
      versiculo_memoria: lineaVersiculo ? lineaVersiculo.replace(/^[•◦\s]*vers[ií]culo[^:]*:\s*/i, '').trim() : null,
    },
  };
};

// Lee el nombre del archivo: 1_01_27_4_6C → clase 1, enero de 2027, grupo 4 a 6, C = contenido
const datosDelNombre = (nombre) => {
  const m = (nombre || '').match(/(\d+)_(\d{1,2})_(\d{2})_(\d+_\d+)\s*([CAI])(?=[^A-Za-z]*\.\w+$)/i);
  if (!m) return null;
  const mes = parseInt(m[2], 10);
  const anio = 2000 + parseInt(m[3], 10);
  return {
    numero: parseInt(m[1], 10),
    mes,
    anio,
    codigo: m[4],
    tipo: m[5].toUpperCase(),
    grupo: CODIGOS_GRUPO[m[4]] || null,
    clave: `${parseInt(m[1], 10)}_${String(mes).padStart(2, '0')}_${m[3]}_${m[4]}`,
  };
};

// Reduce una foto a máximo 1000 px y la convierte a JPG para que pese poco (si no se puede leer, se omite)
const comprimirFoto = async (blob) => {
  try {
    const img = await createImageBitmap(blob);
    const escala = Math.min(1, 1000 / Math.max(img.width, img.height));
    const ancho = Math.round(img.width * escala);
    const alto = Math.round(img.height * escala);
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    const ctx = lienzo.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(img, 0, 0, ancho, alto);
    const reducida = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.78));
    return reducida ? { blob: reducida, ancho, alto } : null;
  } catch (e) {
    return null;
  }
};

// Opción del panel: elegir varios Word y PDF, revisar la vista previa y subirlos
const SubirContenidoClases = ({ isDark }) => {
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Clases de niños'];
  const inputRef = useRef(null);
  const [items, setItems] = useState([]);
  const [leyendo, setLeyendo] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const fechaDe = (it) => {
    const f = domingosDelMes(it.anio, it.mes - 1)[it.numero - 1];
    return f ? new Date(f + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) : null;
  };

  const elegir = async (lista) => {
    setMensaje('');
    setLeyendo(true);
    const porClase = {};
    const sueltos = [];
    for (const archivo of lista) {
      const d = datosDelNombre(archivo.name);
      if (!d) {
        sueltos.push(`«${archivo.name}»: el nombre no sigue el formato (ej. 1_01_27_4_6C.docx).`);
        continue;
      }
      const it = porClase[d.clave] || (porClase[d.clave] = { ...d, contenido: null, actividad: null, errores: [], avisos: [] });
      if (!it.grupo) it.errores.push(`No conozco el código de grupo «${d.codigo}» (usa 4_6, 7_9 o 10_12).`);
      if (d.tipo === 'C') {
        if (!/\.docx$/i.test(archivo.name)) {
          it.errores.push('El contenido (C) debe ser un Word .docx.');
          continue;
        }
        try {
          it.contenido = await leerClaseDelWord(archivo);
          if (!it.contenido.titulo) it.errores.push('No encontré el título en el encabezado («Domingo 1 (…): Título»).');
          if (it.contenido.numeroEnc && it.contenido.numeroEnc !== d.numero) it.avisos.push(`El Word dice «Domingo ${it.contenido.numeroEnc}» pero el nombre dice clase ${d.numero}. Se usará la ${d.numero}.`);
        } catch (e) {
          it.errores.push(e.message || 'No se pudo leer el Word.');
        }
      } else {
        const nombreTipo = d.tipo === 'I' ? 'Las ilustraciones (I)' : 'La actividad (A)';
        if (!/\.pdf$/i.test(archivo.name)) {
          it.errores.push(`${nombreTipo} debe ser un PDF.`);
          continue;
        }
        if (archivo.size > 15 * 1024 * 1024) {
          it.errores.push('El PDF pesa más de 15 MB.');
          continue;
        }
        if (d.tipo === 'I') it.ilustraciones = archivo;
        else it.actividad = archivo;
      }
    }
    Object.values(porClase).forEach((it) => {
      if (!domingosDelMes(it.anio, it.mes - 1)[it.numero - 1]) it.errores.push(`${NOMBRES_MESES[it.mes - 1] || 'Ese mes'} ${it.anio} no tiene domingo ${it.numero}.`);
    });
    const ordenados = Object.values(porClase).sort((a, b) => a.anio - b.anio || a.mes - b.mes || ORDEN_GRUPOS.indexOf(a.grupo) - ORDEN_GRUPOS.indexOf(b.grupo) || a.numero - b.numero);
    setItems(ordenados);
    if (sueltos.length) setMensaje(sueltos.join('\n'));
    setLeyendo(false);
  };

  const guardarUna = async (it) => {
    const mesAnio = `${NOMBRES_MESES[it.mes - 1]} ${it.anio}`;
    const { data: temas, error: errorTema } = await supabase.from('temas_mensuales').select('id').ilike('mes_anio', mesAnio).limit(1);
    if (errorTema) throw errorTema;
    let temaId = temas && temas[0] && temas[0].id;
    if (!temaId) {
      const { data, error } = await supabase
        .from('temas_mensuales')
        .insert([{ titulo_tema: mesAnio, mes_anio: mesAnio, orden: (it.anio - 2027) * 12 + it.mes }])
        .select('id')
        .single();
      if (error) throw error;
      temaId = data.id;
    }
    const datos = {};
    if (it.contenido) {
      // Fotos de muestra: se borran las anteriores de esta clase y se suben las nuevas, ya reducidas
      const { data: viejas } = await supabase.storage.from('clases').list(it.clave);
      if (viejas && viejas.length) await supabase.storage.from('clases').remove(viejas.map((f) => `${it.clave}/${f.name}`));
      let n = 0;
      const secciones = [];
      for (const s of it.contenido.secciones) {
        const imagenes = [];
        for (const foto of s.fotos || []) {
          const lista = await comprimirFoto(foto);
          if (!lista) continue;
          n += 1;
          const ruta = `${it.clave}/foto${n}.jpg`;
          const { error } = await supabase.storage.from('clases').upload(ruta, lista.blob, { contentType: 'image/jpeg', upsert: true });
          if (error) throw error;
          imagenes.push({ url: `${supabase.storage.from('clases').getPublicUrl(ruta).data.publicUrl}?v=${Date.now()}`, ancho: lista.ancho, alto: lista.alto });
        }
        secciones.push({ titulo: s.titulo, tiempo: s.tiempo, texto: s.texto, ...(s.tablas ? { tablas: s.tablas } : {}), ...(imagenes.length ? { imagenes } : {}) });
      }
      Object.assign(datos, it.contenido.campos, { titulo_clase: it.contenido.titulo, texto_base: it.contenido.textoBase || null, secciones });
    }
    if (it.actividad) {
      const ruta = `${it.clave}A.pdf`;
      const { error } = await supabase.storage.from('clases').upload(ruta, it.actividad, { contentType: 'application/pdf', upsert: true });
      if (error) throw error;
      datos.url_pdf = `${supabase.storage.from('clases').getPublicUrl(ruta).data.publicUrl}?v=${Date.now()}`;
    }
    if (it.ilustraciones) {
      const ruta = `${it.clave}I.pdf`;
      const { error } = await supabase.storage.from('clases').upload(ruta, it.ilustraciones, { contentType: 'application/pdf', upsert: true });
      if (error) throw error;
      datos.url_ilustraciones = `${supabase.storage.from('clases').getPublicUrl(ruta).data.publicUrl}?v=${Date.now()}`;
    }
    const { data: existentes, error: errorBuscar } = await supabase.from('clases_detalle').select('id').eq('tema_id', temaId).eq('rango_edad', it.grupo).eq('numero_clase', it.numero).limit(1);
    if (errorBuscar) throw errorBuscar;
    if (existentes && existentes[0]) {
      const { error } = await supabase.from('clases_detalle').update(datos).eq('id', existentes[0].id);
      if (error) throw error;
    } else {
      if (!it.contenido) throw new Error('Esta clase todavía no existe: sube también su Word.');
      const { error } = await supabase.from('clases_detalle').insert([{ tema_id: temaId, rango_edad: it.grupo, numero_clase: it.numero, ...datos }]);
      if (error) throw error;
    }
  };

  const listas = items.filter((it) => it.errores.length === 0);
  const subir = async () => {
    setSubiendo(true);
    const fallas = [];
    let hechas = 0;
    for (const it of listas) {
      setMensaje(`Subiendo ${hechas + 1} de ${listas.length}…`);
      try {
        await guardarUna(it);
        hechas += 1;
      } catch (e) {
        fallas.push(`Clase ${it.numero} de ${it.grupo}: ${e.message || 'no se pudo guardar'}`);
      }
    }
    setSubiendo(false);
    setItems(fallas.length ? items : []);
    setMensaje(`Listo: ${hechas} de ${listas.length} clases guardadas.${fallas.length ? '\n' + fallas.join('\n') : ''}`);
  };

  return (
    <View>
      <Text style={{ color: colors.textSub, fontSize: 13, lineHeight: 19, marginBottom: 12 }}>Elige los Word (contenido) y los PDF (actividad e ilustraciones) de una vez. Nombre: clase_mes_año_grupo y la letra C, A o I. Ej. 1_01_27_4_6C.docx, 1_01_27_4_6A.pdf y 1_01_27_4_6I.pdf</Text>
      {Platform.OS === 'web' ? (
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          style={{ display: 'none' }}
          onChange={(e) => {
            const lista = Array.from(e.target.files || []);
            e.target.value = '';
            if (lista.length) elegir(lista);
          }}
        />
      ) : null}
      <TouchableOpacity onPress={() => inputRef.current && inputRef.current.click()} disabled={leyendo || subiendo} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textSub, backgroundColor: colors.cardBg, marginBottom: 12 }}>
        {leyendo ? <ActivityIndicator color={colors.textSub} /> : <Feather name="file-plus" size={20} color={colors.textSub} />}
        <Text style={{ flex: 1, color: colors.textMain, fontWeight: '700', fontSize: 14 }}>{leyendo ? 'Leyendo archivos…' : 'Elegir archivos (Word y PDF)'}</Text>
      </TouchableOpacity>

      {items.map((it) => (
        <View key={it.clave} style={{ backgroundColor: colors.cardBg, borderWidth: 1, borderColor: it.errores.length ? '#C97A7A' : colors.cardBorder, borderRadius: 20, padding: 14, marginBottom: 10 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain }}>{it.contenido && it.contenido.titulo ? it.contenido.titulo : `Clase ${it.numero}`}</Text>
          <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>
            Clase {it.numero} • {fechaDe(it) || `${NOMBRES_MESES[it.mes - 1] || '?'} ${it.anio}`} • {it.grupo || it.codigo}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {[
              ['Contenido', it.contenido, it.contenido ? `${it.contenido.secciones.length} secciones${it.contenido.totalFotos ? ` • ${it.contenido.totalFotos} fotos` : ''}` : 'sin Word'],
              ['Actividad', it.actividad, it.actividad ? 'PDF listo' : 'sin PDF'],
              ['Ilustraciones', it.ilustraciones, it.ilustraciones ? 'PDF listo' : 'sin PDF'],
            ].map(([etq, ok, det]) => (
              <View key={etq} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: ok ? paleta.fondo : colors.background }}>
                <Feather name={ok ? 'check' : 'minus'} size={13} color={ok ? paleta.texto : colors.textSub} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: ok ? paleta.texto : colors.textSub }}>
                  {etq}: {det}
                </Text>
              </View>
            ))}
          </View>
          {it.contenido && it.contenido.textoBase ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 8 }}>Texto base: {it.contenido.textoBase}</Text> : null}
          {it.contenido ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 4 }}>{it.contenido.secciones.map((s) => s.titulo).join(' • ')}</Text> : null}
          {it.avisos.map((t, i) => (
            <Text key={`a${i}`} style={{ fontSize: 12, color: '#C9A227', marginTop: 6 }}>
              • {t}
            </Text>
          ))}
          {it.errores.map((t, i) => (
            <Text key={`e${i}`} style={{ fontSize: 12, color: '#C97A7A', marginTop: 6 }}>
              • {t}
            </Text>
          ))}
        </View>
      ))}

      {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, lineHeight: 19, marginBottom: 8 }}>{mensaje}</Text> : null}
      {listas.length > 0 ? (
        <TouchableOpacity onPress={subir} disabled={subiendo} style={[styles.primaryButton, { backgroundColor: isDark ? paleta.fondo : paleta.texto, opacity: subiendo ? 0.6 : 1 }]}>
          {subiendo ? (
            <ActivityIndicator color={isDark ? paleta.texto : '#FFFFFF'} />
          ) : (
            <Text style={[styles.primaryButtonText, { color: isDark ? paleta.texto : '#FFFFFF' }]}>
              Subir {listas.length} {listas.length === 1 ? 'clase' : 'clases'}
            </Text>
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

// Ventana para tomar lista de una clase: buscar a un niño, o agregarlo si no existe
const ModalAsistencia = ({ visible, onCerrar, fecha, grupo, isDark, usuario }) => {
  const colors = getColors(isDark);
  const [paso, setPaso] = useState('inicio');
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState([]);
  const [asistentes, setAsistentes] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarAsistentes = async () => {
    if (!fecha) return;
    const { data } = await supabase.from('asistencia_clases').select('id, nino_id, ninos(nombre_completo)').eq('fecha', fecha).eq('grupo', grupo).order('created_at', { ascending: true });
    setAsistentes(data || []);
  };

  useEffect(() => {
    if (visible) {
      setPaso('inicio');
      setTexto('');
      setResultados([]);
      setMensaje('');
      cargarAsistentes();
    }
  }, [visible]);

  useEffect(() => {
    if (paso !== 'buscar' || texto.trim().length < 2) {
      setResultados([]);
      return;
    }
    let cancelado = false;
    const espera = setTimeout(async () => {
      const { data } = await supabase.rpc('buscar_ninos', { p_texto: texto.trim(), p_exacto: false });
      if (!cancelado) setResultados(data || []);
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [texto, paso]);

  const registrar = async (nino) => {
    if (asistentes.some((a) => a.nino_id === nino.id)) {
      setMensaje(`${nino.nombre_completo} ya está en la lista.`);
      return false;
    }
    const { error } = await supabase.from('asistencia_clases').insert([{ fecha, grupo, nino_id: nino.id, registrado_por: usuario }]);
    if (error) {
      setMensaje(error.code === '23505' ? `${nino.nombre_completo} ya está en la lista.` : 'No se pudo guardar: ' + error.message);
      return false;
    }
    await cargarAsistentes();
    return true;
  };

  const marcar = async (nino) => {
    setGuardando(true);
    const ok = await registrar(nino);
    setGuardando(false);
    if (ok) {
      setMensaje(`Registrado: ${nino.nombre_completo}`);
      setTexto('');
      setResultados([]);
    }
  };

  const agregarYMarcar = async () => {
    const nombre = nombrePropio(texto);
    if (nombre.length < 3) {
      setMensaje('Escribe el nombre completo del niño.');
      return;
    }
    if (!nombreValido(nombre)) {
      setMensaje(AVISO_NOMBRE);
      return;
    }
    setGuardando(true);
    const { data: existente } = await supabase.rpc('buscar_ninos', { p_texto: nombre, p_exacto: true });
    if (existente && existente.length > 0) {
      setGuardando(false);
      setMensaje(`Ya existe "${existente[0].nombre_completo}". Búscalo y márcalo.`);
      return;
    }
    const { data: nuevo, error } = await supabase
      .from('ninos')
      .insert([{ nombre_completo: nombre, grupo, creado_por: usuario }])
      .select('id, nombre_completo')
      .single();
    if (error) {
      setGuardando(false);
      setMensaje('No se pudo agregar: ' + error.message);
      return;
    }
    const ok = await registrar(nuevo);
    setGuardando(false);
    if (ok) {
      setMensaje(`Registrado: ${nuevo.nombre_completo}`);
      setTexto('');
      setPaso('inicio');
    }
  };

  const quitar = async (id) => {
    const { data } = await supabase.from('asistencia_clases').delete().eq('id', id).select('id');
    if (!data || data.length === 0) setMensaje('No se pudo quitar de la lista.');
    await cargarAsistentes();
  };

  const fechaTexto = fecha ? new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const fechaBonita = fechaTexto.charAt(0).toUpperCase() + fechaTexto.slice(1);
  const estiloInput = { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 10 };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.modalOverlay, { justifyContent: 'flex-start', paddingTop: 40 }]}>
        <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder, maxHeight: '88%' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Tomar lista</Text>
            <TouchableOpacity onPress={onCerrar} accessibilityLabel="Cerrar" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }}>
              <Feather name="x" size={22} color={colors.textSub} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 16 }}>
            {fechaBonita} • {grupo}
          </Text>

          {paso === 'inicio' && (
            <>
              <TouchableOpacity
                style={[styles.primaryButton, { marginTop: 0 }]}
                onPress={() => {
                  setMensaje('');
                  setTexto('');
                  setPaso('buscar');
                }}
              >
                <Feather name="search" size={16} color="#FFFFFF" />
                <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Buscar niño</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder }]}
                onPress={() => {
                  setMensaje('');
                  setTexto('');
                  setPaso('agregar');
                }}
              >
                <Feather name="user-plus" size={16} color={colors.textMain} />
                <Text style={[styles.primaryButtonText, { color: colors.textMain, marginLeft: 8 }]}>Agregar niño</Text>
              </TouchableOpacity>
              {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 12 }}>{mensaje}</Text> : null}
              <Text style={{ color: colors.textMain, fontWeight: '700', marginTop: 20, marginBottom: 8 }}>Asistencia ({asistentes.length})</Text>
              <ScrollView style={{ maxHeight: 220 }}>
                {asistentes.length === 0 ? (
                  <Text style={{ color: colors.textSub, fontSize: 13 }}>Todavía no hay niños registrados en esta clase.</Text>
                ) : (
                  asistentes.map((a) => (
                    <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
                      <Text style={{ flex: 1, color: colors.textMain, fontSize: 14 }}>{a.ninos ? a.ninos.nombre_completo : '—'}</Text>
                      <TouchableOpacity onPress={() => quitar(a.id)} style={{ padding: 6 }}>
                        <Feather name="x" size={16} color={colors.textSub} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </ScrollView>
            </>
          )}

          {paso === 'buscar' && (
            <>
              <TextInput
                style={[styles.input, estiloInput]}
                placeholder="Nombre del niño..."
                placeholderTextColor={colors.textSub}
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  setMensaje('');
                }}
                autoFocus
              />
              {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 8 }}>{mensaje}</Text> : null}
              <ScrollView style={{ maxHeight: 200 }}>
                {resultados.map((n) => (
                  <TouchableOpacity key={n.id} onPress={() => marcar(n)} disabled={guardando} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.textMain, fontSize: 14 }}>{ponerMayusculas(n.nombre_completo)}</Text>
                      <Text style={{ color: colors.textSub, fontSize: 12 }}>{n.grupo}</Text>
                    </View>
                    {asistentes.some((a) => a.nino_id === n.id) ? <Feather name="check-circle" size={18} color={colors.textSub} /> : <Feather name="plus-circle" size={18} color={colors.textMain} />}
                  </TouchableOpacity>
                ))}
                {texto.trim().length >= 2 && resultados.length === 0 && (
                  <View style={{ paddingVertical: 10 }}>
                    <Text style={{ color: colors.textSub, fontSize: 13 }}>No encontré a "{texto.trim()}".</Text>
                    <TouchableOpacity style={[styles.primaryButton, { marginTop: 12 }]} onPress={() => setPaso('agregar')}>
                      <Feather name="user-plus" size={16} color="#FFFFFF" />
                      <Text style={[styles.primaryButtonText, { marginLeft: 8, fontSize: 14 }]}>Agregarlo como niño nuevo</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
              <TouchableOpacity
                onPress={() => {
                  setPaso('inicio');
                  setTexto('');
                  setMensaje('');
                }}
                style={{ marginTop: 16, alignItems: 'center' }}
              >
                <Text style={{ color: colors.textSub, fontSize: 14 }}>Listo, volver a la lista</Text>
              </TouchableOpacity>
            </>
          )}

          {paso === 'agregar' && (
            <>
              <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 8 }}>Nombre completo del niño (quedará en el grupo {grupo}):</Text>
              <TextInput
                style={[styles.input, estiloInput]}
                placeholder="Nombre y apellido"
                placeholderTextColor={colors.textSub}
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  setMensaje('');
                }}
                autoFocus
              />
              {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 8 }}>{mensaje}</Text> : null}
              <TouchableOpacity style={[styles.primaryButton, { marginTop: 4 }]} onPress={agregarYMarcar} disabled={guardando}>
                {guardando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Guardar y marcar asistencia</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setPaso('inicio');
                  setTexto('');
                  setMensaje('');
                }}
                style={{ marginTop: 16, alignItems: 'center' }}
              >
                <Text style={{ color: colors.textSub, fontSize: 14 }}>Cancelar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

// ==========================================
// CLASE DE JÓVENES: tomar lista (encargado de jóvenes y admin general)
// ==========================================
// Domingo de hoy, o el último domingo si hoy es otro día
const ultimoDomingo = () => {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return fechaISO(d);
};
const ModalAsistenciaJovenes = ({ visible, onCerrar, isDark }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Jóvenes'];
  const [fecha, setFecha] = useState(ultimoDomingo());
  const [paso, setPaso] = useState('inicio');
  const [texto, setTexto] = useState('');
  const [esVisita, setEsVisita] = useState(false);
  const [resultados, setResultados] = useState([]);
  const [asistentes, setAsistentes] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarAsistentes = async (f = fecha) => {
    const { data } = await supabase.from('asistencia_jovenes').select('id, joven_id, visita, jovenes(nombre_completo)').eq('fecha', f).order('created_at', { ascending: true });
    setAsistentes(data || []);
  };
  useEffect(() => {
    if (visible) {
      const f = ultimoDomingo();
      setFecha(f);
      setPaso('inicio');
      setTexto('');
      setResultados([]);
      setMensaje('');
      cargarAsistentes(f);
    }
  }, [visible]);
  const cambiarDomingo = (n) => {
    const nueva = sumarDiasISO(fecha, n * 7);
    if (nueva > ultimoDomingo()) return;
    setFecha(nueva);
    setMensaje('');
    cargarAsistentes(nueva);
  };
  useEffect(() => {
    if (paso !== 'buscar' || texto.trim().length < 2) {
      setResultados([]);
      return;
    }
    let cancelado = false;
    const espera = setTimeout(async () => {
      const { data } = await supabase.rpc('buscar_jovenes', { p_texto: texto.trim(), p_exacto: false });
      if (!cancelado) setResultados(data || []);
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [texto, paso]);

  const registrar = async (joven) => {
    if (asistentes.some((a) => a.joven_id === joven.id)) {
      setMensaje(`${joven.nombre_completo} ya está en la lista.`);
      return false;
    }
    const { error } = await supabase.from('asistencia_jovenes').insert([{ fecha, joven_id: joven.id }]);
    if (error) {
      setMensaje(error.code === '23505' ? `${joven.nombre_completo} ya está en la lista.` : 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
      return false;
    }
    await cargarAsistentes();
    return true;
  };
  const marcar = async (joven) => {
    setGuardando(true);
    const ok = await registrar(joven);
    setGuardando(false);
    if (ok) {
      setMensaje(`Registrado: ${joven.nombre_completo}`);
      setTexto('');
      setResultados([]);
    }
  };
  const agregarYMarcar = async () => {
    const nombre = nombrePropio(texto);
    if (nombre.length < 3) return setMensaje('Escribe el nombre completo.');
    if (!nombreValido(nombre)) return setMensaje(AVISO_NOMBRE);
    setGuardando(true);
    const { data: existente } = await supabase.rpc('buscar_jovenes', { p_texto: nombre, p_exacto: true });
    if (existente && existente.length > 0) {
      setGuardando(false);
      return setMensaje(`Ya existe "${existente[0].nombre_completo}". Búscalo y márcalo.`);
    }
    const { data: nuevo, error } = await supabase.from('jovenes').insert([{ nombre_completo: nombre, es_visita: esVisita }]).select('id, nombre_completo, es_visita').single();
    if (error) {
      setGuardando(false);
      return setMensaje('No se pudo agregar. Revisa tu conexión e intenta de nuevo.');
    }
    const ok = await registrar(nuevo);
    setGuardando(false);
    if (ok) {
      setMensaje(`Registrado: ${nuevo.nombre_completo}${nuevo.es_visita ? ' (visita)' : ''}`);
      setTexto('');
      setEsVisita(false);
      setPaso('inicio');
    }
  };
  const quitar = async (id) => {
    const { data } = await supabase.from('asistencia_jovenes').delete().eq('id', id).select('id');
    if (!data || data.length === 0) setMensaje('No se pudo quitar de la lista.');
    await cargarAsistentes();
  };

  const d = new Date(fecha + 'T00:00:00');
  const fechaBonita = `Dom ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  const esHoy = fecha === ultimoDomingo();
  const jovenes = asistentes.filter((a) => !a.visita);
  const visitas = asistentes.filter((a) => a.visita);
  const estiloInput = { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 10 };
  const flecha = (activa) => ({ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardBg, alignItems: 'center', justifyContent: 'center', opacity: activa ? 1 : 0.35 });
  const nombreDe = (a) => (a.jovenes ? a.jovenes.nombre_completo : '—');
  const bloque = (titulo, lista, vacio) => (
    <>
      <Text style={{ color: colors.textMain, fontWeight: '700', marginTop: 16, marginBottom: 6 }}>
        {titulo} ({lista.length})
      </Text>
      {lista.length === 0 ? (
        <Text style={{ color: colors.textSub, fontSize: 13 }}>{vacio}</Text>
      ) : (
        lista.map((a) => (
          <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
            <Text style={{ flex: 1, color: colors.textMain, fontSize: 14 }}>{nombreDe(a)}</Text>
            <TouchableOpacity onPress={() => quitar(a.id)} style={{ padding: 6 }} accessibilityLabel={`Quitar a ${nombreDe(a)}`}>
              <Feather name="x" size={16} color={colors.textSub} />
            </TouchableOpacity>
          </View>
        ))
      )}
    </>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.modalOverlay, { justifyContent: 'flex-start', paddingTop: 40 }]}>
        <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder, maxHeight: '88%' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Tomar lista</Text>
            <TouchableOpacity onPress={onCerrar} accessibilityLabel="Cerrar" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }}>
              <Feather name="x" size={22} color={colors.textSub} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 12 }}>Clase de jóvenes</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 16 }}>
            <TouchableOpacity onPress={() => cambiarDomingo(-1)} style={flecha(true)} accessibilityLabel="Domingo anterior">
              <Feather name="chevron-left" size={18} color={colors.textSub} />
            </TouchableOpacity>
            <View style={{ minWidth: 150, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: p.fondo }}>
              <Text style={{ fontSize: 15.5, fontWeight: '800', color: p.texto }}>{fechaBonita}</Text>
              {esHoy ? null : <Text style={{ fontSize: 11, fontWeight: '600', color: p.texto, opacity: 0.8 }}>Domingo anterior</Text>}
            </View>
            <TouchableOpacity onPress={() => cambiarDomingo(1)} disabled={esHoy} style={flecha(!esHoy)} accessibilityLabel="Domingo siguiente">
              <Feather name="chevron-right" size={18} color={colors.textSub} />
            </TouchableOpacity>
          </View>

          {paso === 'inicio' && (
            <>
              <TouchableOpacity
                style={[styles.primaryButton, { marginTop: 0, backgroundColor: isDark ? p.fondo : p.texto }]}
                onPress={() => {
                  setMensaje('');
                  setTexto('');
                  setPaso('buscar');
                }}
              >
                <Feather name="search" size={16} color={isDark ? p.texto : '#FFFFFF'} />
                <Text style={[styles.primaryButtonText, { marginLeft: 8, color: isDark ? p.texto : '#FFFFFF' }]}>Buscar joven</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder }]}
                onPress={() => {
                  setMensaje('');
                  setTexto('');
                  setEsVisita(false);
                  setPaso('agregar');
                }}
              >
                <Feather name="user-plus" size={16} color={colors.textMain} />
                <Text style={[styles.primaryButtonText, { color: colors.textMain, marginLeft: 8 }]}>Agregar joven</Text>
              </TouchableOpacity>
              {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 12 }}>{mensaje}</Text> : null}
              <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 16 }}>
                {jovenes.length} {jovenes.length === 1 ? 'joven' : 'jóvenes'} · {visitas.length} visita{visitas.length === 1 ? '' : 's'} · {asistentes.length} en total
              </Text>
              <ScrollView style={{ maxHeight: 300 }}>
                {bloque('Jóvenes', jovenes, 'Todavía no hay jóvenes registrados este domingo.')}
                {bloque('Visitas', visitas, 'Sin visitas este domingo.')}
              </ScrollView>
            </>
          )}

          {paso === 'buscar' && (
            <>
              <TextInput
                style={[styles.input, estiloInput]}
                placeholder="Nombre del joven..."
                placeholderTextColor={colors.textSub}
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  setMensaje('');
                }}
                autoFocus
              />
              {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 8 }}>{mensaje}</Text> : null}
              <ScrollView style={{ maxHeight: 220 }}>
                {resultados.map((j) => (
                  <TouchableOpacity key={j.id} onPress={() => marcar(j)} disabled={guardando} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.textMain, fontSize: 14 }}>{ponerMayusculas(j.nombre_completo)}</Text>
                      {j.es_visita ? <Text style={{ color: colors.textSub, fontSize: 12 }}>Visita</Text> : null}
                    </View>
                    {asistentes.some((a) => a.joven_id === j.id) ? <Feather name="check-circle" size={18} color={colors.textSub} /> : <Feather name="plus-circle" size={18} color={colors.textMain} />}
                  </TouchableOpacity>
                ))}
                {texto.trim().length >= 2 && resultados.length === 0 && (
                  <View style={{ paddingVertical: 10 }}>
                    <Text style={{ color: colors.textSub, fontSize: 13 }}>No encontré a "{texto.trim()}".</Text>
                    <TouchableOpacity style={[styles.primaryButton, { marginTop: 12, backgroundColor: isDark ? p.fondo : p.texto }]} onPress={() => setPaso('agregar')}>
                      <Feather name="user-plus" size={16} color={isDark ? p.texto : '#FFFFFF'} />
                      <Text style={[styles.primaryButtonText, { marginLeft: 8, fontSize: 14, color: isDark ? p.texto : '#FFFFFF' }]}>Agregarlo como nuevo</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
              <TouchableOpacity
                onPress={() => {
                  setPaso('inicio');
                  setTexto('');
                  setMensaje('');
                }}
                style={{ marginTop: 16, alignItems: 'center' }}
              >
                <Text style={{ color: colors.textSub, fontSize: 14 }}>Listo, volver a la lista</Text>
              </TouchableOpacity>
            </>
          )}

          {paso === 'agregar' && (
            <>
              <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 8 }}>Nombre completo:</Text>
              <TextInput
                style={[styles.input, estiloInput]}
                placeholder="Nombre y apellido"
                placeholderTextColor={colors.textSub}
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  setMensaje('');
                }}
                autoFocus
              />
              <TouchableOpacity onPress={() => setEsVisita(!esVisita)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, marginBottom: 6 }}>
                <Interruptor value={esVisita} onValueChange={setEsVisita} color={p.fondo} isDark={isDark} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: colors.textMain }}>Es visita</Text>
                  <Text style={{ fontSize: 12, color: colors.textSub }}>Se muestra aparte en la lista y en el resumen</Text>
                </View>
              </TouchableOpacity>
              {mensaje ? <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 8 }}>{mensaje}</Text> : null}
              <TouchableOpacity style={[styles.primaryButton, { marginTop: 4, backgroundColor: isDark ? p.fondo : p.texto }]} onPress={agregarYMarcar} disabled={guardando}>
                {guardando ? <ActivityIndicator color={isDark ? p.texto : '#FFFFFF'} /> : <Text style={[styles.primaryButtonText, { color: isDark ? p.texto : '#FFFFFF' }]}>Guardar y marcar asistencia</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setPaso('inicio');
                  setTexto('');
                  setMensaje('');
                }}
                style={{ marginTop: 16, alignItems: 'center' }}
              >
                <Text style={{ color: colors.textSub, fontSize: 14 }}>Cancelar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

// Jóvenes (encargado de jóvenes y admin general): buscar, corregir nombre, marcar visita, juntar repetidos o borrar
const ListaJovenesAdmin = ({ isDark }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Jóvenes'];
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState([]);
  const [asistencias, setAsistencias] = useState({});
  const [abierto, setAbierto] = useState(null);
  const [nombre, setNombre] = useState('');
  const [esVisita, setEsVisita] = useState(false);
  const [modo, setModo] = useState('editar'); // 'editar' o 'juntar'
  const [textoOtro, setTextoOtro] = useState('');
  const [otros, setOtros] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });
  const cerrarAlerta = () => setAlerta((a) => ({ ...a, visible: false }));
  const campo = [styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 0 }];

  const contar = async (lista) => {
    if (!lista.length) return;
    const { data } = await supabase.from('asistencia_jovenes').select('joven_id').in('joven_id', lista.map((j) => j.id));
    const cuenta = {};
    (data || []).forEach((a) => (cuenta[a.joven_id] = (cuenta[a.joven_id] || 0) + 1));
    setAsistencias((prev) => ({ ...prev, ...Object.fromEntries(lista.map((j) => [j.id, cuenta[j.id] || 0])) }));
  };
  const buscar = async (t) => {
    if (t.trim().length < 2) return setResultados([]);
    const { data } = await supabase.rpc('buscar_jovenes', { p_texto: t.trim(), p_exacto: false });
    setResultados(data || []);
    contar(data || []);
  };
  useEffect(() => {
    const espera = setTimeout(() => buscar(texto), 250);
    return () => clearTimeout(espera);
  }, [texto]);
  useEffect(() => {
    if (modo !== 'juntar' || textoOtro.trim().length < 2) return setOtros([]);
    const espera = setTimeout(async () => {
      const { data } = await supabase.rpc('buscar_jovenes', { p_texto: textoOtro.trim(), p_exacto: false });
      const lista = (data || []).filter((j) => !abierto || j.id !== abierto.id);
      setOtros(lista);
      contar(lista);
    }, 250);
    return () => clearTimeout(espera);
  }, [textoOtro, modo]);

  const abrir = (j) => {
    if (abierto && abierto.id === j.id) return setAbierto(null);
    setAbierto(j);
    setNombre(j.nombre_completo || '');
    setEsVisita(!!j.es_visita);
    setModo('editar');
    setTextoOtro('');
    setMensaje('');
  };
  const guardar = async () => {
    const limpio = nombrePropio(nombre);
    if (limpio.length < 3) return setMensaje('Escribe el nombre completo.');
    if (!nombreValido(limpio)) return setMensaje(AVISO_NOMBRE);
    const { data: iguales } = await supabase.rpc('buscar_jovenes', { p_texto: limpio, p_exacto: true });
    const otro = (iguales || []).find((x) => x.id !== abierto.id);
    if (otro) return setMensaje(`Ya existe "${otro.nombre_completo}". Si es la misma persona, usa «Juntar con otro».`);
    setGuardando(true);
    const { error } = await supabase.from('jovenes').update({ nombre_completo: limpio, es_visita: esVisita }).eq('id', abierto.id);
    setGuardando(false);
    if (error) return setMensaje('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    setAbierto(null);
    buscar(texto);
  };
  const juntar = (queda, quita) =>
    setAlerta({
      visible: true,
      titulo: 'Juntar jóvenes',
      mensaje: `Se queda «${queda.nombre_completo}» y se borra «${quita.nombre_completo}». Su asistencia (${asistencias[quita.id] || 0}) pasa al que se queda. ¿Continuar?`,
      textoConfirmar: 'Sí, juntar',
      onCancelar: cerrarAlerta,
      isDark,
      onConfirmar: async () => {
        cerrarAlerta();
        const { data: motivo, error } = await supabase.rpc('juntar_jovenes', { p_queda: queda.id, p_quita: quita.id });
        if (error || motivo) return setMensaje(motivo || 'No se pudo juntar. Revisa tu conexión e intenta de nuevo.');
        setAbierto(null);
        setTexto(queda.nombre_completo);
        buscar(queda.nombre_completo);
      },
    });
  const borrar = (j) =>
    setAlerta({
      visible: true,
      titulo: 'Borrar joven',
      mensaje: `¿Borrar a «${j.nombre_completo}»?`,
      textoConfirmar: 'Sí, borrar',
      onCancelar: cerrarAlerta,
      isDark,
      onConfirmar: async () => {
        cerrarAlerta();
        const { error } = await supabase.from('jovenes').delete().eq('id', j.id);
        if (error) return setMensaje('No se pudo borrar.');
        setAbierto(null);
        buscar(texto);
      },
    });
  const pildora = (activa) => ({ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: activa ? p.fondo : colors.cardBorder, backgroundColor: activa ? p.fondo : 'transparent' });

  return (
    <View>
      <TextInput style={campo} value={texto} onChangeText={setTexto} placeholder="Buscar joven por nombre…" placeholderTextColor={colors.textSub} />
      {texto.trim().length >= 2 && resultados.length === 0 ? <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 10 }}>No encontré a nadie con ese nombre.</Text> : null}
      {resultados.map((j) => {
        const abiertoAqui = abierto && abierto.id === j.id;
        const total = asistencias[j.id];
        return (
          <View key={j.id} style={{ marginTop: 10, borderRadius: 20, borderWidth: 1, borderColor: abiertoAqui ? p.fondo : colors.cardBorder, backgroundColor: colors.cardBg, overflow: 'hidden' }}>
            <TouchableOpacity onPress={() => abrir(j)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain }}>{ponerMayusculas(j.nombre_completo)}</Text>
                <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>
                  {j.es_visita ? 'Visita' : 'Joven'}
                  {total !== undefined ? ` · ${total} asistencia${total === 1 ? '' : 's'}` : ''}
                </Text>
              </View>
              <Feather name={abiertoAqui ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSub} />
            </TouchableOpacity>
            {abiertoAqui ? (
              <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                  {[
                    { valor: 'editar', texto: 'Editar' },
                    { valor: 'juntar', texto: 'Juntar con otro' },
                  ].map((o) => (
                    <TouchableOpacity key={o.valor} onPress={() => setModo(o.valor)} style={pildora(modo === o.valor)}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: modo === o.valor ? p.texto : colors.textSub }}>{o.texto}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {modo === 'editar' ? (
                  <>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, marginBottom: 6 }}>Nombre completo</Text>
                    <TextInput style={campo} value={nombre} onChangeText={setNombre} placeholderTextColor={colors.textSub} />
                    <TouchableOpacity onPress={() => setEsVisita(!esVisita)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, marginTop: 6 }}>
                      <Interruptor value={esVisita} onValueChange={setEsVisita} color={p.fondo} isDark={isDark} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textMain }}>Es visita</Text>
                        <Text style={{ fontSize: 12, color: colors.textSub }}>Si ya viene seguido, quítale la marca: desde el próximo domingo cuenta como joven</Text>
                      </View>
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                      <TouchableOpacity onPress={guardar} disabled={guardando} style={{ flexGrow: 1, height: 46, borderRadius: 999, backgroundColor: p.fondo, alignItems: 'center', justifyContent: 'center' }}>
                        {guardando ? <ActivityIndicator color={p.texto} /> : <Text style={{ fontSize: 14.5, fontWeight: '800', color: p.texto }}>Guardar</Text>}
                      </TouchableOpacity>
                      {total === 0 ? (
                        <TouchableOpacity onPress={() => borrar(j)} style={{ height: 46, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: '#E0806A', alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#E0806A' }}>Borrar</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {total > 0 ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 8 }}>Tiene asistencia registrada, por eso no se puede borrar. Si está repetido, usa «Juntar con otro».</Text> : null}
                  </>
                ) : (
                  <>
                    <Text style={{ fontSize: 13, color: colors.textSub, marginBottom: 8 }}>Busca el otro registro de la misma persona y elige cuál nombre se queda.</Text>
                    <TextInput style={campo} value={textoOtro} onChangeText={setTextoOtro} placeholder="Buscar el otro registro…" placeholderTextColor={colors.textSub} />
                    {otros.map((o) => (
                      <View key={o.id} style={{ marginTop: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.cardBorder }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textMain }}>{ponerMayusculas(o.nombre_completo)}</Text>
                        <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 2 }}>
                          {o.es_visita ? 'Visita' : 'Joven'}
                          {asistencias[o.id] !== undefined ? ` · ${asistencias[o.id]} asistencia${asistencias[o.id] === 1 ? '' : 's'}` : ''}
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                          <TouchableOpacity onPress={() => juntar(j, o)} style={pildora(false)}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textMain }}>Se queda «{ponerMayusculas(j.nombre_completo)}»</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => juntar(o, j)} style={pildora(false)}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textMain }}>Se queda «{ponerMayusculas(o.nombre_completo)}»</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </>
                )}
                {mensaje ? <Text style={{ fontSize: 13, color: '#E0806A', marginTop: 10 }}>{mensaje}</Text> : null}
              </View>
            ) : null}
          </View>
        );
      })}
      <AlertaPersonalizada {...alerta} />
    </View>
  );
};

// ==========================================
// RESPALDO COMPLETO (solo administradores): un Excel con una hoja por cada parte de la app
// ==========================================
const TABLAS_RESPALDO = [
  { tabla: 'maestros', hoja: 'Hermanos', quitar: ['pin_acceso', 'user_id'] },
  { tabla: 'clases_asignadas', hoja: 'Rol de clases' },
  { tabla: 'programa_servicios', hoja: 'Rol de predicaciones' },
  { tabla: 'cena_turnos', hoja: 'Cena del Señor' },
  { tabla: 'solicitudes_sustitucion', hoja: 'Solicitudes de apoyo' },
  { tabla: 'ofertas_intercambio', hoja: 'Ofertas de intercambio' },
  { tabla: 'ninos', hoja: 'Niños' },
  { tabla: 'asistencia_clases', hoja: 'Asistencia de niños' },
  { tabla: 'jovenes', hoja: 'Jóvenes' },
  { tabla: 'asistencia_jovenes', hoja: 'Asistencia de jóvenes' },
  { tabla: 'peticiones_oracion', hoja: 'Peticiones', quitar: ['user_id'] },
  { tabla: 'actividades', hoja: 'Calendario' },
  { tabla: 'temas_mensuales', hoja: 'Temas del mes' },
  { tabla: 'clases', hoja: 'Contenido de clases' },
  { tabla: 'clases_detalle', hoja: 'Detalle de clases' },
  { tabla: 'coritos', hoja: 'Coritos' },
  { tabla: 'anexo_rol', hoja: 'Rol del anexo' },
  { tabla: 'bautismos', hoja: 'Bautismos', quitar: ['nombre_clave'] },
];
// La librería de Excel se carga solo al descargar, para no hacer más pesada la app
const cargarLibreriaExcel = () =>
  new Promise((resolver, fallar) => {
    if (window.XLSX) return resolver(window.XLSX);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => (window.XLSX ? resolver(window.XLSX) : fallar(new Error('sin XLSX')));
    s.onerror = fallar;
    document.head.appendChild(s);
  });
const RespaldoAdmin = ({ isDark }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Usuarios'];
  const [estado, setEstado] = useState('');
  const [trabajando, setTrabajando] = useState(false);
  const descargar = async () => {
    setTrabajando(true);
    setEstado('Preparando…');
    try {
      const XLSX = await cargarLibreriaExcel();
      const libro = XLSX.utils.book_new();
      const resumen = [];
      for (const t of TABLAS_RESPALDO) {
        setEstado(`Leyendo ${t.hoja.toLowerCase()}…`);
        let filas;
        try {
          filas = await traerTodo(() => supabase.from(t.tabla).select('*').order('id', { ascending: true }));
        } catch (e) {
          try {
            filas = await traerTodo(() => supabase.from(t.tabla).select('*'));
          } catch (e2) {
            filas = null;
          }
        }
        const limpias = (filas || []).map((f) => {
          const fila = {};
          Object.keys(f).forEach((k) => {
            if ((t.quitar || []).includes(k)) return;
            const v = f[k];
            fila[k] = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : v;
          });
          return fila;
        });
        const hoja = filas === null ? XLSX.utils.aoa_to_sheet([['No se pudo leer esta parte.']]) : limpias.length ? XLSX.utils.json_to_sheet(limpias) : XLSX.utils.aoa_to_sheet([['Sin registros']]);
        XLSX.utils.book_append_sheet(libro, hoja, t.hoja.slice(0, 31));
        resumen.push([t.hoja, filas === null ? 'No se pudo leer' : limpias.length]);
      }
      const portada = XLSX.utils.aoa_to_sheet([['Respaldo de Indus app'], ['Fecha', fechaISO(new Date())], ['Descargado por', usuarioActivoGlobal || ''], [], ['Parte', 'Registros'], ...resumen]);
      XLSX.utils.book_append_sheet(libro, portada, 'Resumen');
      libro.SheetNames.unshift(libro.SheetNames.pop()); // la portada va primero
      XLSX.writeFile(libro, `respaldo-indus-app_${fechaISO(new Date())}.xlsx`);
      setEstado(`Listo: se descargaron ${resumen.length} hojas. Guárdalo en tu Drive o en un lugar seguro.`);
    } catch (e) {
      setEstado('No se pudo preparar el respaldo. Revisa tu conexión e intenta de nuevo.');
    }
    setTrabajando(false);
  };
  return (
    <View>
      <Text style={{ fontSize: 13.5, lineHeight: 20, color: colors.textSub, marginBottom: 14 }}>
        Descarga un archivo de Excel con todo lo capturado en la app: hermanos (sin PIN), roles, Cena del Señor, solicitudes, niños y jóvenes con su asistencia, peticiones, calendario, temas, contenido de clases y coritos (sin audios). Guárdalo en tu Drive o en un lugar seguro.
      </Text>
      <TouchableOpacity onPress={descargar} disabled={trabajando} style={{ height: 50, borderRadius: 999, backgroundColor: p.fondo, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: trabajando ? 0.7 : 1 }}>
        {trabajando ? <ActivityIndicator color={p.texto} /> : <Feather name="download" size={17} color={p.texto} />}
        <Text style={{ fontSize: 15, fontWeight: '800', color: p.texto }}>{trabajando ? 'Preparando respaldo…' : 'Descargar respaldo completo'}</Text>
      </TouchableOpacity>
      {estado ? <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 10, textAlign: 'center' }}>{estado}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 14 }}>
        <Feather name="lock" size={13} color={colors.textSub} style={{ marginTop: 2 }} />
        <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: colors.textSub }}>Incluye nombres, teléfonos y peticiones. Compártelo solo con quien deba tenerlo.</Text>
      </View>
    </View>
  );
};

// ==========================================
// ROL DEL ANEXO (centros de rehabilitación: Pesquería y San Nicolás)
// ==========================================
const LUGARES_ANEXO = ['Pesquería', 'San Nicolás'];
// Pesquería en fucsia y San Nicolás en naranja (como en el rol impreso)
const COLOR_LUGAR_ANEXO = {
  claro: { 'Pesquería': { fondo: '#E9AED6', texto: '#6A1F55' }, 'San Nicolás': { fondo: '#F4B27C', texto: '#6B330C' } },
  oscuro: { 'Pesquería': { fondo: '#CB8DB8', texto: '#3D0F30' }, 'San Nicolás': { fondo: '#E39A5E', texto: '#4A2006' } },
};
// Las horas son fijas: sábado 9:00 am en los dos; domingo 4:00 pm Pesquería y 5:00 pm San Nicolás
const horaAnexo = (fecha, lugar) => (new Date(fecha + 'T00:00:00').getDay() === 6 ? '9:00 am' : lugar === 'Pesquería' ? '4:00 pm' : '5:00 pm');

function RolAnexoScreen({ navigation, route }) {
  // Si se abre desde un aviso, esa fecha se resalta y el botón de confirmar late
  const anexoId = route?.params?.anexoId;
  const esObjetivo = (r) => !!anexoId && String(r.id) === String(anexoId);
  const pulso = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!anexoId) return;
    const anim = Animated.loop(Animated.sequence([Animated.timing(pulso, { toValue: 1.4, duration: 500, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(pulso, { toValue: 1, duration: 500, useNativeDriver: Platform.OS !== 'web' })]));
    anim.start();
    return () => anim.stop();
  }, [anexoId]);
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const ancho = columnas >= 2 ? 1000 : 850;
  const tono = isDark ? 'oscuro' : 'claro';
  const paleta = PALETA_MENU[tono]['Anexo'];
  const [rol, setRol] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mapaNombres, setMapaNombres] = useState({});
  const [lugar, setLugar] = useState('Todos');
  const [refrescando, setRefrescando] = useState(false);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });
  const cerrarAlerta = () => setAlerta((a) => ({ ...a, visible: false }));
  const yo = (usuarioActivoGlobal || '').toLowerCase();
  const puedeTodo = puedeArea('anexo');
  const [itemApoyo, setItemApoyo] = useState(null);
  const [maestrosElegibles, setMaestrosElegibles] = useState([]);

  const cargar = async () => {
    const hoy = fechaISO(new Date());
    const { data } = await supabase.from('anexo_rol').select('*').gte('fecha', hoy).order('fecha', { ascending: true });
    setRol((data || []).sort((a, b) => (a.fecha !== b.fecha ? a.fecha.localeCompare(b.fecha) : LUGARES_ANEXO.indexOf(a.lugar) - LUGARES_ANEXO.indexOf(b.lugar))));
    setMapaNombres(await cargarMapaNombres());
    const { data: lista } = await supabase.rpc('nombres_publicos');
    setMaestrosElegibles((lista || []).filter((m) => m.elegible_anexo));
  };
  useFocusEffect(
    React.useCallback(() => {
      cargar().then(() => setCargando(false));
    }, []),
  );
  const onRefresh = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };
  const confirmar = async (item) => {
    const { data, error } = await supabase.rpc('confirmar_anexo', { p_id: item.id });
    if (error || data) return setAlerta({ visible: true, titulo: 'No se pudo confirmar', mensaje: data || 'Revisa tu conexión e intenta de nuevo.', onConfirmar: cerrarAlerta, isDark });
    setRol((prev) => prev.map((x) => (x.id === item.id ? { ...x, estado_confirmacion: 'confirmado' } : x)));
  };
  // El encargado del anexo (o el admin) puede confirmar por otro hermano
  const confirmarPorOtro = (item) =>
    setAlerta({
      visible: true,
      titulo: 'Confirmar por otro',
      mensaje: `¿Confirmar la clase de ${nombreEnRol(item, mapaNombres)} en ${item.lugar}?`,
      textoConfirmar: 'Confirmar',
      onCancelar: cerrarAlerta,
      onConfirmar: () => {
        cerrarAlerta();
        confirmar(item);
      },
      isDark,
    });

  // Pedir apoyo: igual que en predicaciones (alguien específico o cualquiera elegible; cubrir o intercambio)
  const enviarSolicitudApoyo = async (item, opciones = {}) => {
    const { destino = null, tipo = null, fechaIntercambioId = null } = opciones;
    const { data: existente } = await supabase.from('solicitudes_sustitucion').select('id').eq('anexo_rol_id', item.id).eq('estado', 'Pendiente');
    if (existente && existente.length > 0) return setAlerta({ visible: true, titulo: 'Ya existe', mensaje: 'Ya hay una solicitud de apoyo pendiente para esta fecha.', onConfirmar: cerrarAlerta, isDark });
    const d = new Date(item.fecha + 'T00:00:00');
    const { error } = await supabase.from('solicitudes_sustitucion').insert([
      {
        mes_anio: d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }),
        titulo_tema: `${['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()} • ${item.lugar} • ${horaAnexo(item.fecha, item.lugar)}`,
        grupo_clase: 'Anexo',
        maestro_solicitante: item.nombre_usuario,
        anexo_rol_id: item.id,
        fecha_referencia: item.fecha,
        maestro_destino: destino,
        tipo_intercambio: tipo,
        anexo_rol_id_intercambio: fechaIntercambioId,
      },
    ]);
    if (error) setAlerta({ visible: true, titulo: 'Error', mensaje: error.message, onConfirmar: cerrarAlerta, isDark });
    else mostrarMensaje(destino ? 'Tu solicitud se envió a esa persona' : 'Tu solicitud ya está en solicitudes de apoyo');
  };

  const esMia = (r) => (r.nombre_usuario || '').toLowerCase() === yo;
  const mias = rol.filter(esMia);
  const visibles = rol.filter((r) => lugar === 'Todos' || r.lugar === lugar);
  const diaTexto = (f) => {
    const d = new Date(f + 'T00:00:00');
    return { letra: ['D', 'L', 'M', 'M', 'J', 'V', 'S'][d.getDay()], num: `${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}` };
  };
  // Agrupado por mes y por día. Con un solo lugar elegido se separa en sábados y domingos (cada uno lleva su
  // propio tema general, como en el rol impreso) y una franja marca cuando empieza otro tema general.
  const agrupar = (lista) => {
    const meses = [];
    let temaActual = null;
    lista.forEach((r) => {
      const clave = r.fecha.slice(0, 7);
      let m = meses[meses.length - 1];
      if (!m || m.clave !== clave) {
        const d = new Date(r.fecha + 'T00:00:00');
        m = { clave, nombre: `${NOMBRES_MESES[d.getMonth()].toUpperCase()}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`, dias: [] };
        meses.push(m);
      }
      let dia = m.dias[m.dias.length - 1];
      if (!dia || dia.fecha !== r.fecha) {
        dia = { fecha: r.fecha, items: [], franja: null };
        m.dias.push(dia);
      }
      if (lugar !== 'Todos' && r.tema_general && r.tema_general !== temaActual) {
        dia.franja = r.tema_general;
        temaActual = r.tema_general;
      }
      dia.items.push(r);
    });
    return meses;
  };
  const esSabado = (r) => new Date(r.fecha + 'T00:00:00').getDay() === 6;
  const bloques = (lugar === 'Todos' ? [{ titulo: null, lista: visibles }] : [{ titulo: 'SÁBADOS · 9:00 AM', lista: visibles.filter(esSabado) }, { titulo: `DOMINGOS · ${lugar === 'Pesquería' ? '4:00 PM' : '5:00 PM'}`, lista: visibles.filter((r) => !esSabado(r)) }])
    .filter((b) => b.lista.length)
    .map((b) => ({ ...b, meses: agrupar(b.lista) }));

  const pastillaLugar = (r) => {
    const c = COLOR_LUGAR_ANEXO[tono][r.lugar] || paleta;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: c.fondo, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
        <Feather name="map-pin" size={11} color={c.texto} />
        <Text style={{ fontSize: 12, fontWeight: '800', color: c.texto }}>
          {r.lugar} · {horaAnexo(r.fecha, r.lugar)}
        </Text>
      </View>
    );
  };
  const botones = (r) => {
    const mia = esMia(r);
    const invitado = !r.nombre_usuario;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {r.estado_confirmacion === 'confirmado' ? (
          <Feather name="check-circle" size={17} color={isDark ? '#9FD3BF' : '#2F6E5E'} style={{ padding: 6 }} />
        ) : mia ? (
          <TouchableOpacity onPress={() => confirmar(r)} style={{ padding: 6 }} accessibilityLabel="Confirmar">
            <Animated.View style={{ transform: [{ scale: esObjetivo(r) ? pulso : 1 }] }}>
              <Feather name="thumbs-up" size={18} color={esObjetivo(r) ? paleta.texto : colors.textSub} />
            </Animated.View>
          </TouchableOpacity>
        ) : puedeTodo && !invitado ? (
          <TouchableOpacity onPress={() => confirmarPorOtro(r)} style={{ padding: 6 }} accessibilityLabel="Confirmar por otro">
            <Feather name="clock" size={16} color="#C9A227" />
          </TouchableOpacity>
        ) : null}
        {mia || (puedeTodo && !invitado) ? (
          <TouchableOpacity onPress={() => setItemApoyo(r)} style={{ padding: 6, marginLeft: 2 }} accessibilityLabel="Pedir apoyo">
            <Feather name="repeat" size={18} color={colors.textSub} />
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };
  const renglon = (r, idx, total, conNombre = true) => (
    <View key={r.id} style={{ paddingVertical: 12, borderBottomWidth: idx < total - 1 ? 1 : 0, borderBottomColor: colors.cardBorder }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>{pastillaLugar(r)}</View>
        {botones(r)}
      </View>
      {conNombre ? (
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain, marginTop: 8 }}>
          {nombreEnRol(r, mapaNombres)}
          {esMia(r) ? <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSub }}>  · Tú</Text> : null}
        </Text>
      ) : null}
      {conNombre && r.usuario_original ? <Text style={{ fontSize: 12, color: colors.textSub, textDecorationLine: 'line-through', marginTop: 1 }}>{nombreEnRol({ nombre_usuario: r.usuario_original }, mapaNombres)}</Text> : null}
      <Text style={{ fontSize: 14, color: colors.textMain, marginTop: conNombre ? 2 : 8 }}>{r.tema}</Text>
      <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>
        {r.base_biblica}
        {lugar === 'Todos' && r.tema_general ? `  ·  ${r.tema_general}` : ''}
      </Text>
    </View>
  );
  const fila = (fecha, contenido, destacada, objetivo) => {
    const t = diaTexto(fecha);
    return (
      <View key={fecha} style={{ flexDirection: 'row', marginBottom: 14 }}>
        <View style={{ width: 56, alignItems: 'center', paddingTop: 14 }}>
          <Text style={{ fontSize: 21, fontWeight: '700', color: colors.textMain }}>{t.letra}</Text>
          <Text style={{ fontSize: 13, color: colors.textSub }}>{t.num}</Text>
        </View>
        <View style={{ flex: 1, backgroundColor: objetivo ? (isDark ? 'rgba(244, 178, 124, 0.16)' : '#FDF1E7') : colors.cardBg, borderRadius: 28, borderWidth: destacada ? 2 : 1, borderColor: destacada ? paleta.fondo : colors.cardBorder, paddingHorizontal: 16 }}>{contenido}</View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }} refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={colors.textSub} />}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: ancho, alignItems: 'center', marginBottom: 15 }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Rol del anexo</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>Centros de rehabilitación</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        <View style={{ width: '95%', maxWidth: ancho, marginBottom: 15 }}>
          <BotonChico icono="clipboard" texto="Solicitudes de apoyo" categoria="Anexo" isDark={isDark} onPress={() => navigation.navigate('Tablon', { soloGrupo: 'Anexo' })} />
        </View>
        <View style={{ width: '95%', maxWidth: ancho }}>
          {cargando ? <Esqueleto isDark={isDark} filas={4} /> : null}
          {!cargando && mias.length > 0 ? (
            <>
              <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1.2, color: colors.textMain, marginBottom: 10 }}>MIS FECHAS EN EL ANEXO</Text>
              {mias.map((r) => fila(r.fecha, renglon(r, 0, 1, false), true, esObjetivo(r)))}
            </>
          ) : null}
          {!cargando && rol.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
              <Feather name="map-pin" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
              <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Sin rol del anexo por ahora</Text>
              <Text style={[styles.emptyText, { color: colors.textSub }]}>Cuando se suba el rol, aquí aparecerán las fechas de Pesquería y San Nicolás.</Text>
            </View>
          ) : null}
          {!cargando && rol.length > 0 ? (
            <>
              <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1.2, color: colors.textMain, marginTop: mias.length ? 10 : 0, marginBottom: 10 }}>ROL COMPLETO</Text>
              <PildorasResumen opciones={['Todos', ...LUGARES_ANEXO].map((v) => ({ valor: v, texto: v }))} valor={lugar} onCambiar={setLugar} categoria="Anexo" isDark={isDark} />
              {visibles.length === 0 ? <Text style={{ color: colors.textSub, textAlign: 'center', marginTop: 20 }}>No hay fechas programadas.</Text> : null}
              {bloques.map((bl) => (
                <View key={bl.titulo || 'todos'}>
                  {bl.titulo ? <Text style={{ fontSize: 15, fontWeight: '800', color: (COLOR_LUGAR_ANEXO[tono][lugar] || paleta).texto, backgroundColor: (COLOR_LUGAR_ANEXO[tono][lugar] || paleta).fondo, alignSelf: 'stretch', textAlign: 'center', borderRadius: 14, paddingVertical: 8, marginTop: 6, marginBottom: 12, overflow: 'hidden' }}>{lugar.toUpperCase()} · {bl.titulo}</Text> : null}
                  {bl.meses.map((m) => (
                    <View key={m.clave}>
                      <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1.2, color: colors.textMain, marginTop: 4, marginBottom: 10 }}>{m.nombre}</Text>
                      {m.dias.map((d) => (
                        <React.Fragment key={d.fecha}>
                          {d.franja ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: (COLOR_LUGAR_ANEXO[tono][lugar] || paleta).fondo, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14, marginBottom: 12, alignSelf: 'flex-start', maxWidth: '100%' }}>
                              <Feather name="book-open" size={14} color={colors.textMain} />
                              <Text style={{ flexShrink: 1, fontSize: 13, color: colors.textMain }}>
                                Tema general: <Text style={{ fontWeight: '800' }}>{d.franja}</Text>
                              </Text>
                            </View>
                          ) : null}
                          {fila(d.fecha, d.items.map((r, i) => renglon(r, i, d.items.length)))}
                        </React.Fragment>
                      ))}
                    </View>
                  ))}
                </View>
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
      <AlertaPersonalizada {...alerta} />
      <ModalSolicitarApoyo
        visible={!!itemApoyo}
        tipoItem="anexo"
        item={itemApoyo}
        maestrosElegibles={maestrosElegibles}
        usuarioPropio={usuarioActivoGlobal}
        isDark={isDark}
        onCancelar={() => setItemApoyo(null)}
        onConfirmar={async (opciones) => {
          const item = itemApoyo;
          setItemApoyo(null);
          await enviarSolicitudApoyo(item, opciones);
        }}
      />
    </SafeAreaView>
  );
}

// ==========================================
// ADMINISTRACIÓN → ANEXO: subir o corregir el rol (CSV) y revisar los nombres que la app no reconoce
// ==========================================
const SubirRolAnexo = ({ isDark }) => {
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Anexo'];
  const [filas, setFilas] = useState([]);
  const [errores, setErrores] = useState([]);
  const [hermanos, setHermanos] = useState([]);
  const [recordados, setRecordados] = useState({}); // nombre del archivo (sin acentos) → { nombre_usuario, invitado }
  const [eleccion, setEleccion] = useState({}); // nombre del archivo → nombre_usuario, o 'invitado'
  const [buscando, setBuscando] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });
  const cerrarAlerta = () => setAlerta((a) => ({ ...a, visible: false }));
  const normal = (t) => sinAcentos(String(t || '')).toLowerCase().replace(/\s+/g, ' ').trim();
  useEffect(() => {
    supabase.rpc('nombres_publicos').then(({ data }) => setHermanos(data || []));
    supabase
      .from('anexo_nombres')
      .select('*')
      .then(({ data }) => {
        const mapa = {};
        (data || []).forEach((r) => {
          mapa[normal(r.nombre)] = r;
        });
        setRecordados(mapa);
      });
  }, []);
  const porUsuario = (u) => hermanos.find((h) => (h.nombre_usuario || '').toLowerCase() === (u || '').toLowerCase());
  // Candidatos: mismo nombre de pila y el apellido empieza igual («Rdz» → Rodríguez, «Hdz» → Hernández)
  const candidatos = (nombre) => {
    const exacto = hermanos.filter((h) => normal(h.nombre_completo) === normal(nombre));
    if (exacto.length === 1) return { exacto: exacto[0], lista: exacto };
    const partes = normal(nombre).replace(/\bjr\b\.?/, '').trim().split(' ');
    const lista = hermanos.filter((h) => {
      const p = normal(h.nombre_completo).split(' ');
      if (p[0] !== partes[0]) return false;
      if (partes.length < 2) return true;
      const ap = partes[partes.length - 1];
      return p.slice(1).some((x) => x[0] === ap[0] && (ap.length <= 3 ? true : x.startsWith(ap.slice(0, 3))));
    });
    return { exacto: null, lista };
  };
  const leer = (texto) => {
    const lineas = texto.replace(/^﻿/, '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
    if (lineas.length < 2) {
      setFilas([]);
      setErrores([]);
      return setAlerta({ visible: true, titulo: 'Revisa el archivo', mensaje: 'No se encontraron fechas en el archivo.', onConfirmar: cerrarAlerta, isDark });
    }
    const separador = (lineas[0].match(/;/g) || []).length > (lineas[0].match(/,/g) || []).length ? ';' : ',';
    const partir = (l) => {
      const c = [];
      let a = '';
      let q = false;
      for (const ch of l) {
        if (ch === '"') q = !q;
        else if (ch === separador && !q) {
          c.push(a.trim());
          a = '';
        } else a += ch;
      }
      c.push(a.trim());
      return c;
    };
    const enc = partir(lineas[0]).map(normalizarEncabezado);
    const col = (...n) => enc.findIndex((h) => n.includes(h));
    const i = { fecha: col('fecha'), lugar: col('lugar'), expositor: col('expositor', 'nombre'), tg: col('tema_general', 'serie'), tema: col('tema'), base: col('base_biblica', 'base', 'cita') };
    if (i.fecha < 0 || i.lugar < 0 || i.expositor < 0) {
      setFilas([]);
      setErrores([]);
      return setAlerta({ visible: true, titulo: 'Revisa el archivo', mensaje: 'El archivo debe tener las columnas Fecha, Lugar, Expositor, Tema general, Tema y Base bíblica.', onConfirmar: cerrarAlerta, isDark });
    }
    const lista = [];
    const errs = [];
    const vistas = new Set();
    lineas.slice(1).forEach((l, n) => {
      const v = partir(l);
      const t = (v[i.fecha] || '').trim();
      const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const fecha = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : iso ? t : '';
      const lugarFila = LUGARES_ANEXO.find((x) => normal(x) === normal(v[i.lugar]));
      const expositor = (v[i.expositor] || '').trim();
      if (!fecha || isNaN(new Date(fecha + 'T00:00:00'))) return errs.push(`Fila ${n + 2}: no se entiende la fecha «${t}» (usa día/mes/año).`);
      if (![0, 6].includes(new Date(fecha + 'T00:00:00').getDay())) return errs.push(`Fila ${n + 2}: ${t} no es sábado ni domingo.`);
      if (!lugarFila) return errs.push(`Fila ${n + 2}: el lugar debe ser Pesquería o San Nicolás.`);
      if (!expositor) return errs.push(`Fila ${n + 2}: falta el expositor.`);
      if (vistas.has(`${fecha}|${lugarFila}`)) return errs.push(`Fila ${n + 2}: ${t} en ${lugarFila} está repetido.`);
      vistas.add(`${fecha}|${lugarFila}`);
      lista.push({ fecha, lugar: lugarFila, expositor, tema_general: (v[i.tg] || '').trim() || null, tema: (v[i.tema] || '').trim() || null, base_biblica: (v[i.base] || '').trim() || null });
    });
    setErrores(errs);
    setFilas(lista);
    setEleccion({});
    setBuscando(null);
  };
  // Cómo queda cada nombre: «Invitado: Juan», recordado de otra vez, igual al de la app, o por revisar
  const invitadoDe = (n) => n.match(/^invitad[oa]\b\s*[:\-–]?\s*(.*)$/i);
  const nombres = [...new Set(filas.map((f) => f.expositor).filter((n) => !invitadoDe(n)))];
  const revisados = nombres.map((n) => {
    const r = recordados[normal(n)];
    const c = candidatos(n);
    return { nombre: n, ...c, recordado: r && (r.invitado || porUsuario(r.nombre_usuario)) ? r : null };
  });
  const porRevisar = revisados.filter((x) => !x.exacto && !x.recordado);
  const reconocidos = nombres.length - porRevisar.length;
  const elegido = (x) => eleccion[x.nombre] || (x.lista.length === 1 ? x.lista[0].nombre_usuario : null);
  const faltan = porRevisar.filter((x) => !elegido(x)).length;
  const titular = (n) => {
    const inv = invitadoDe(n);
    if (inv) return { nombre_usuario: null, invitado: inv[1].trim() || 'Invitado' };
    const x = revisados.find((r) => r.nombre === n);
    const e = eleccion[n] || (x.exacto ? x.exacto.nombre_usuario : x.recordado ? (x.recordado.invitado ? 'invitado' : x.recordado.nombre_usuario) : elegido(x));
    return e === 'invitado' ? { nombre_usuario: null, invitado: n } : { nombre_usuario: (porUsuario(e) || {}).nombre_usuario || e, invitado: null };
  };
  // Nadie en los dos anexos el mismo día (también se revisa en la base de datos)
  const choques = () => {
    const vistos = {};
    const lista = [];
    filas.forEach((f) => {
      const u = titular(f.expositor).nombre_usuario;
      if (!u) return;
      const k = `${f.fecha}|${u.toLowerCase()}`;
      if (vistos[k] && vistos[k] !== f.lugar) lista.push(`${ponerMayusculas((porUsuario(u) || {}).nombre_completo || u)} está en los dos anexos el ${f.fecha.split('-').reverse().join('/')}.`);
      vistos[k] = f.lugar;
    });
    return lista;
  };

  const revisarYSubir = async () => {
    const malos = choques();
    if (malos.length) return setAlerta({ visible: true, titulo: 'Revisa el archivo', mensaje: `${malos.slice(0, 5).join('\n')}\n\nNadie puede estar en los dos anexos el mismo día.`, onConfirmar: cerrarAlerta, isDark });
    setSubiendo(true);
    try {
      const nuevas = filas.map((f) => ({ fecha: f.fecha, lugar: f.lugar, ...titular(f.expositor), tema_general: f.tema_general, tema: f.tema, base_biblica: f.base_biblica }));
      const fechas = nuevas.map((f) => f.fecha).sort();
      const actuales = await traerTodo(() => supabase.from('anexo_rol').select('*').gte('fecha', fechas[0]).lte('fecha', fechas[fechas.length - 1]).order('id', { ascending: true }));
      const clave = (r) => `${r.fecha}|${r.lugar}`;
      const porClave = new Map(actuales.map((r) => [clave(r), r]));
      const enArchivo = new Set(nuevas.map(clave));
      const mismo = (a, b) => (a || null) === (b || null);
      const agregar = nuevas.filter((n) => !porClave.has(clave(n)));
      const quitar = actuales.filter((a) => !enArchivo.has(clave(a)));
      const cambiaPersona = [];
      const cambiaTema = [];
      nuevas.forEach((n) => {
        const a = porClave.get(clave(n));
        if (!a) return;
        if ((titularDe(a) || '') !== (n.nombre_usuario || '').toLowerCase() || (!n.nombre_usuario && !mismo(a.invitado, n.invitado))) cambiaPersona.push({ a, n });
        else if (!mismo(a.tema_general, n.tema_general) || !mismo(a.tema, n.tema) || !mismo(a.base_biblica, n.base_biblica)) cambiaTema.push({ a, n });
      });
      setSubiendo(false);
      if (actuales.length && !agregar.length && !quitar.length && !cambiaPersona.length && !cambiaTema.length) return setAlerta({ visible: true, titulo: 'Sin cambios', mensaje: 'El rol del archivo es igual al que ya está en la app.', onConfirmar: cerrarAlerta, isDark });
      const resumen = actuales.length
        ? [agregar.length && `Se agregan ${agregar.length} fecha(s).`, quitar.length && `Se quitan ${quitar.length} fecha(s).`, cambiaPersona.length && `Cambia el expositor en ${cambiaPersona.length} (esas vuelven a quedar por confirmar).`, cambiaTema.length && `Cambia el tema en ${cambiaTema.length} (se conserva la confirmación).`].filter(Boolean).join('\n')
        : `Se suben ${nuevas.length} fechas: ${LUGARES_ANEXO.map((l) => `${l} ${nuevas.filter((f) => f.lugar === l).length}`).join(' y ')}.`;
      setAlerta({
        visible: true,
        titulo: actuales.length ? 'Actualizar rol del anexo' : 'Subir rol del anexo',
        mensaje: `${resumen}\n\n${actuales.length ? 'Se avisa a los hermanos que les cambió algo.' : 'Se avisa a cada hermano que está en el rol.'}`,
        textoConfirmar: 'Subir',
        textoCancelar: 'Cancelar',
        onCancelar: cerrarAlerta,
        onConfirmar: () => {
          cerrarAlerta();
          aplicar({ actuales, agregar, quitar, cambiaPersona, cambiaTema });
        },
        isDark,
      });
    } catch (e) {
      setSubiendo(false);
      setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo revisar el rol actual: ' + e.message, onConfirmar: cerrarAlerta, isDark });
    }
  };

  const aplicar = async ({ actuales, agregar, quitar, cambiaPersona, cambiaTema }) => {
    setSubiendo(true);
    try {
      const hoy = fechaISO(new Date());
      await borrarPorIds(
        'anexo_rol',
        quitar.map((r) => r.id),
      );
      // Primero se liberan las fechas que cambian de expositor (por si alguien pasa de un anexo al otro ese día)
      for (const { a } of cambiaPersona.filter((c) => c.a.nombre_usuario)) {
        const { error } = await supabase.from('anexo_rol').update({ nombre_usuario: null }).eq('id', a.id);
        if (error) throw error;
      }
      for (const { a, n } of cambiaPersona) {
        const { error } = await supabase.from('anexo_rol').update({ nombre_usuario: n.nombre_usuario, invitado: n.invitado, tema_general: n.tema_general, tema: n.tema, base_biblica: n.base_biblica, estado_confirmacion: 'pendiente', usuario_original: null, sustituido_en: null }).eq('id', a.id);
        if (error) throw error;
      }
      for (const { a, n } of cambiaTema) {
        const { error } = await supabase.from('anexo_rol').update({ tema_general: n.tema_general, tema: n.tema, base_biblica: n.base_biblica }).eq('id', a.id);
        if (error) throw error;
      }
      let subidas = [];
      if (agregar.length) {
        const { data, error } = await supabase.from('anexo_rol').insert(agregar).select('id, fecha');
        if (error) throw error;
        subidas = data || [];
      }
      // Se recuerdan los nombres elegidos para la próxima vez
      const aRecordar = Object.entries(eleccion).map(([nombre, e]) => ({ nombre, nombre_usuario: e === 'invitado' ? null : e, invitado: e === 'invitado' }));
      porRevisar.filter((x) => !eleccion[x.nombre] && elegido(x)).forEach((x) => aRecordar.push({ nombre: x.nombre, nombre_usuario: elegido(x), invitado: false }));
      if (aRecordar.length) await supabase.from('anexo_nombres').upsert(aRecordar);
      // Avisos: los meses que no tenían rol cuentan como rol nuevo; lo demás, solo a quien le cambió algo
      const mesesConRol = new Set(actuales.map((r) => r.fecha.slice(0, 7)));
      const nuevosIds = subidas.filter((r) => !mesesConRol.has(r.fecha.slice(0, 7))).map((r) => r.id);
      if (nuevosIds.length) supabase.functions.invoke('recordatorios', { body: { accion: 'rol-nuevo', tipo: 'anexo', ids: nuevosIds } }).catch((e) => console.error('No se pudo avisar del rol nuevo:', e));
      if (actuales.length) {
        const afectados = [...agregar.filter((r) => r.fecha >= hoy && mesesConRol.has(r.fecha.slice(0, 7))).map((r) => r.nombre_usuario), ...quitar.filter((r) => r.fecha >= hoy).flatMap((r) => [r.nombre_usuario, r.usuario_original]), ...cambiaPersona.filter((c) => c.a.fecha >= hoy).flatMap((c) => [c.a.nombre_usuario, c.a.usuario_original, c.n.nombre_usuario]), ...cambiaTema.filter((c) => c.a.fecha >= hoy).map((c) => c.a.nombre_usuario)];
        avisarRolActualizado(afectados, 'anexo', true);
      }
      setFilas([]);
      setErrores([]);
      setEleccion({});
      setRecordados((r) => {
        const m = { ...r };
        aRecordar.forEach((x) => {
          m[normal(x.nombre)] = x;
        });
        return m;
      });
      setAlerta({ visible: true, titulo: actuales.length ? 'Rol actualizado' : '¡Listo!', mensaje: actuales.length ? `Se agregaron ${agregar.length}, se quitaron ${quitar.length} y cambiaron ${cambiaPersona.length + cambiaTema.length} fechas.` : `Se subieron ${agregar.length} fechas del anexo. Ya se avisó a los hermanos.`, onConfirmar: cerrarAlerta, isDark });
    } catch (e) {
      setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo subir el rol: ' + e.message, onConfirmar: cerrarAlerta, isDark });
    }
    setSubiendo(false);
  };

  const pildora = (activa) => ({ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: activa ? paleta.fondo : colors.cardBorder, backgroundColor: activa ? paleta.fondo : 'transparent' });
  const elegir = (nombre, valor) => {
    setEleccion((e) => ({ ...e, [nombre]: valor }));
    setBuscando(null);
  };
  const encontrados = buscando && normal(busqueda).length >= 2 ? hermanos.filter((h) => normal(h.nombre_completo).includes(normal(busqueda)) || normal(h.nombre_usuario).includes(normal(busqueda))).slice(0, 8) : [];
  const bloqueado = faltan > 0 || errores.length > 0 || subiendo;
  return (
    <View>
      <Text style={[styles.topicSubtitle, { color: colors.textSub, marginBottom: 15 }]}>Sube el CSV con las columnas Fecha, Lugar, Expositor, Tema general, Tema y Base bíblica. La hora la pone la app. Si un nombre no coincide con nadie de la app, te pregunto a quién corresponde o si es invitado. Para corregir, vuelve a subir el archivo: solo cambia lo que sea diferente.</Text>
      {Platform.OS === 'web' && (
        <SelectorArchivo
          isDark={isDark}
          etiqueta="Elegir CSV del rol del anexo"
          onArchivo={(evento) => {
            const archivo = evento.target.files[0];
            if (!archivo) return;
            const lector = new FileReader();
            // Excel guarda el CSV a veces en UTF-8 y a veces en el formato de Windows: se aceptan los dos
            lector.onload = (e) => {
              let texto;
              try {
                texto = new TextDecoder('utf-8', { fatal: true }).decode(e.target.result);
              } catch (errorTexto) {
                texto = new TextDecoder('windows-1252').decode(e.target.result);
              }
              leer(texto);
            };
            lector.readAsArrayBuffer(archivo);
          }}
        />
      )}
      {filas.length > 0 || errores.length > 0 ? (
        <View style={[styles.autoGenBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>{filas.length} fechas en el archivo</Text>
          <Text style={{ color: colors.textMain, fontSize: 13, marginTop: 4 }}>
            {LUGARES_ANEXO.map((l) => `${l}: ${filas.filter((f) => f.lugar === l).length}`).join(' · ')} · {reconocidos} de {nombres.length} expositores reconocidos
          </Text>
          {errores.length ? <Text style={{ color: '#C97A7A', fontSize: 13, fontWeight: '700', marginTop: 10 }}>Corrige estas filas y vuelve a subir el archivo:</Text> : null}
          {errores.slice(0, 6).map((e) => (
            <Text key={e} style={{ color: '#C97A7A', fontSize: 12, marginTop: 4 }}>
              {e}
            </Text>
          ))}
          {errores.length > 6 ? <Text style={{ color: '#C97A7A', fontSize: 12, marginTop: 4 }}>…y {errores.length - 6} más.</Text> : null}
          {porRevisar.length ? (
            <>
              <Text style={{ color: colors.textMain, fontSize: 14, fontWeight: '800', marginTop: 16 }}>Nombres por revisar ({porRevisar.length})</Text>
              <Text style={{ color: colors.textSub, fontSize: 12.5, marginTop: 2 }}>Elige a quién corresponde cada uno. Se recuerda para la próxima vez.</Text>
              {porRevisar.map((x) => {
                const e = elegido(x);
                const otro = e && e !== 'invitado' && !x.lista.some((h) => h.nombre_usuario === e) ? porUsuario(e) : null;
                return (
                  <View key={x.nombre} style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.cardBorder }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textMain }}>
                      «{x.nombre}» <Text style={{ fontWeight: '400', color: colors.textSub }}>· {filas.filter((f) => f.expositor === x.nombre).length} fecha(s)</Text>
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      {[...x.lista, ...(otro ? [otro] : [])].map((h) => (
                        <TouchableOpacity key={h.nombre_usuario} onPress={() => elegir(x.nombre, h.nombre_usuario)} style={pildora(e === h.nombre_usuario)}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: e === h.nombre_usuario ? paleta.texto : colors.textMain }}>{ponerMayusculas(h.nombre_completo)}</Text>
                        </TouchableOpacity>
                      ))}
                      <TouchableOpacity onPress={() => elegir(x.nombre, 'invitado')} style={pildora(e === 'invitado')}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: e === 'invitado' ? paleta.texto : colors.textSub }}>Invitado</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          setBuscando(buscando === x.nombre ? null : x.nombre);
                          setBusqueda('');
                        }}
                        style={pildora(buscando === x.nombre)}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '700', color: buscando === x.nombre ? paleta.texto : colors.textSub }}>Buscar otro…</Text>
                      </TouchableOpacity>
                    </View>
                    {x.lista.length === 0 && !e && buscando !== x.nombre ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 6 }}>No encontré a nadie parecido en la app.</Text> : null}
                    {buscando === x.nombre ? (
                      <View style={{ marginTop: 10 }}>
                        <TextInput value={busqueda} onChangeText={setBusqueda} autoFocus placeholder="Escribe parte del nombre" placeholderTextColor={colors.textSub} style={{ borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.textMain, backgroundColor: colors.background }} />
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                          {encontrados.map((h) => (
                            <TouchableOpacity key={h.nombre_usuario} onPress={() => elegir(x.nombre, h.nombre_usuario)} style={pildora(false)}>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMain }}>{ponerMayusculas(h.nombre_completo)}</Text>
                            </TouchableOpacity>
                          ))}
                          {normal(busqueda).length >= 2 && encontrados.length === 0 ? <Text style={{ fontSize: 12, color: colors.textSub }}>Nadie con ese nombre.</Text> : null}
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </>
          ) : null}
          <TouchableOpacity onPress={revisarYSubir} disabled={bloqueado} style={[styles.primaryButton, { marginTop: 18, backgroundColor: isDark ? paleta.fondo : paleta.texto, opacity: bloqueado ? 0.5 : 1 }]}>
            {subiendo ? <ActivityIndicator color={isDark ? paleta.texto : '#FFFFFF'} /> : <Text style={[styles.primaryButtonText, { color: isDark ? paleta.texto : '#FFFFFF' }]}>{errores.length ? 'Corrige el archivo' : faltan > 0 ? `Falta revisar ${faltan} nombre(s)` : 'Revisar y subir'}</Text>}
          </TouchableOpacity>
        </View>
      ) : null}
      <AlertaPersonalizada {...alerta} />
    </View>
  );
};

// ==========================================
// PANTALLA 0: LOGIN
// ==========================================
function LoginScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const [usuarioLogin, setUsuarioLogin] = useState('');
  const [pinLogin, setPinLogin] = useState('');
  const [ingresando, setIngresando] = useState(false);
  const { width: anchoVentana, height: altoVentana } = useWindowDimensions();
  const esTactil = Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  const compacto = esTactil && anchoVentana > altoVentana;
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });

  const cerrarAlerta = () => setAlerta({ ...alerta, visible: false });

  async function iniciarSesion() {
    if (!usuarioLogin || !pinLogin) return setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'Ingresa tu usuario y PIN.' });
    setIngresando(true);
    try {
      const email = `${usuarioSeguro(usuarioLogin)}@indus.app`;
      const password = `IndusApp-${pinLogin.trim()}`;
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError || !authData.session) {
        setAlerta({ visible: true, titulo: 'Acceso denegado', mensaje: 'Usuario o PIN incorrectos.' });
      } else {
        const { data, error } = await supabase.from('maestros').select('*').eq('user_id', authData.user.id).single();
        if (error || !data) {
          setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se encontró tu perfil de maestro.' });
        } else {
                    usuarioActivoGlobal = data.nombre_usuario;
          guardarAccesoGlobal(data);
          vincularOneSignal(data.nombre_usuario);
          setUsuarioLogin('');
          setPinLogin('');
          navigation.replace('MenuPrincipal');
        }
      }
    } catch (error) {
      setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo iniciar sesión.' });
    } finally {
      setIngresando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: compacto ? 'flex-start' : 'center', alignItems: 'center', padding: 20, paddingTop: compacto ? 12 : 20 }}>
          <View style={{ width: '100%', maxWidth: 450 }}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: compacto ? 110 : 180, height: compacto ? 78 : 128, resizeMode: 'contain', alignSelf: 'center', marginBottom: compacto ? 12 : 30 }} />
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.textSub }]}>Usuario</Text>
              <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholderTextColor={colors.textSub} value={usuarioLogin} onChangeText={(t) => setUsuarioLogin(t.replace(/\s/g, '').toLowerCase())} autoCapitalize="none" autoCorrect={false} spellCheck={false} />
            </View>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.textSub }]}>PIN</Text>
              <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholderTextColor={colors.textSub} value={pinLogin} onChangeText={setPinLogin} keyboardType="numeric" maxLength={4} secureTextEntry={true} />
            </View>
            <TouchableOpacity style={[styles.primaryButton, ingresando && styles.buttonDisabled]} onPress={iniciarSesion} disabled={ingresando}>
              {ingresando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Entrar</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <AlertaPersonalizada visible={alerta.visible} titulo={alerta.titulo} mensaje={alerta.mensaje} onConfirmar={cerrarAlerta} isDark={isDark} />
    </SafeAreaView>
  );
}
// Áreas de «Avisos como administrador» en Ajustes
const AREAS_AVISO_ADMIN = [
  ['ninos', 'Clases de niños', 'Clases de niños'],
  ['predicaciones', 'Predicaciones y Cena', 'Predicaciones'],
  ['peticiones', 'Peticiones', 'Petición'],
  ['anexo', 'Anexo', 'Anexo'],
];

// ==========================================
// MENSAJE LIGERO: cuando algo sale bien, un aviso breve abajo que se va solo (sin ventana que cerrar)
// ==========================================
let mostrarMensajeGlobal = null;
const mostrarMensaje = (texto) => {
  if (mostrarMensajeGlobal) mostrarMensajeGlobal(texto);
};
const MensajeLigero = () => {
  const { isDark } = useContext(ThemeContext);
  const [texto, setTexto] = useState('');
  const opacidad = useRef(new Animated.Value(0)).current;
  const animacion = useRef(null);
  useEffect(() => {
    mostrarMensajeGlobal = (t) => {
      setTexto(t);
      if (animacion.current) animacion.current.stop();
      opacidad.setValue(0);
      animacion.current = Animated.sequence([Animated.timing(opacidad, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }), Animated.delay(2600), Animated.timing(opacidad, { toValue: 0, duration: 300, useNativeDriver: Platform.OS !== 'web' })]);
      animacion.current.start(({ finished }) => finished && setTexto(''));
    };
    return () => {
      mostrarMensajeGlobal = null;
    };
  }, []);
  if (!texto) return null;
  return (
    <Animated.View style={{ pointerEvents: 'none', position: 'absolute', left: 16, right: 16, bottom: 28, alignItems: 'center', opacity: opacidad, zIndex: 9999 }}>
      <View style={{ maxWidth: 520, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: isDark ? '#F2F0EA' : '#2B2A27', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 18, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
        <Feather name="check-circle" size={18} color={isDark ? '#2F6E5E' : '#9FD3BF'} />
        <Text style={{ flexShrink: 1, fontSize: 14, fontWeight: '600', color: isDark ? '#2B2A27' : '#F2F0EA' }}>{texto}</Text>
      </View>
    </Animated.View>
  );
};

// ==========================================
// CAJITAS GRISES AL CARGAR: la silueta de lo que va a aparecer, en lugar de la ruedita
// ==========================================
const Esqueleto = ({ isDark, filas = 3, conFecha = true }) => {
  const colors = getColors(isDark);
  const pulso = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const anim = Animated.loop(Animated.sequence([Animated.timing(pulso, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(pulso, { toValue: 0.55, duration: 700, useNativeDriver: Platform.OS !== 'web' })]));
    anim.start();
    return () => anim.stop();
  }, []);
  const gris = isDark ? '#3A3835' : '#DDDAD3';
  const barra = (ancho, alto = 12, extra = {}) => <View style={{ width: ancho, height: alto, borderRadius: alto / 2, backgroundColor: gris, ...extra }} />;
  return (
    <Animated.View style={{ opacity: pulso }}>
      {Array.from({ length: filas }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', marginBottom: 14 }}>
          {conFecha ? (
            <View style={{ width: 56, alignItems: 'center', paddingTop: 14, gap: 6 }}>
              {barra(18, 18, { borderRadius: 6 })}
              {barra(34, 10)}
            </View>
          ) : null}
          <View style={{ flex: 1, backgroundColor: colors.cardBg, borderRadius: 28, borderWidth: 1, borderColor: colors.cardBorder, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 14, backgroundColor: gris }} />
            <View style={{ flex: 1, gap: 8 }}>
              {barra('62%')}
              {barra('38%', 10)}
            </View>
          </View>
        </View>
      ))}
    </Animated.View>
  );
};

// ==========================================
// CÓMO ACTIVAR LOS AVISOS (cuando el navegador o el teléfono los bloqueó)
// ==========================================
const PASOS_AVISOS = [
  { clave: 'android', titulo: 'Android (Chrome)', pasos: ['Mantén presionado el ícono de Indus app y toca «Información de la app».', 'Entra a «Notificaciones» y actívalas.', 'Si abres la app desde Chrome: toca el candado junto a la dirección → Permisos → Notificaciones → Permitir.'] },
  { clave: 'ios', titulo: 'iPhone', pasos: ['Abre Ajustes del iPhone y baja hasta encontrar «Indus app».', 'Toca «Notificaciones» y activa «Permitir notificaciones».', 'Los avisos solo llegan si abres la app desde su ícono en la pantalla de inicio (no desde Safari).'] },
  { clave: 'pc', titulo: 'Computadora (Chrome o Edge)', pasos: ['Toca el candado junto a la dirección de la app.', 'En «Notificaciones» elige «Permitir».', 'Vuelve a cargar la página.'] },
];
const sistemaDelUsuario = () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  return /iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'pc';
};
// Texto de un solo renglón: si no cabe, se desliza despacio para que se alcance a leer todo
const TextoQueCorre = ({ texto, style }) => {
  const [anchoCaja, setAnchoCaja] = useState(0);
  const [anchoTexto, setAnchoTexto] = useState(0);
  const mover = useRef(new Animated.Value(0)).current;
  const sobra = Math.max(0, Math.ceil(anchoTexto - anchoCaja));
  useEffect(() => {
    mover.setValue(0);
    if (!anchoCaja || sobra < 4) return;
    const vuelta = Animated.loop(
      Animated.sequence([
        Animated.delay(1600),
        Animated.timing(mover, { toValue: -sobra, duration: sobra * 28, easing: (t) => t, useNativeDriver: Platform.OS !== 'web' }),
        Animated.delay(1600),
        Animated.timing(mover, { toValue: 0, duration: 450, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    vuelta.start();
    return () => vuelta.stop();
  }, [sobra, anchoCaja, texto]);
  return (
    <View style={{ flex: 1, overflow: 'hidden', pointerEvents: 'none' }} onLayout={(e) => setAnchoCaja(e.nativeEvent.layout.width)}>
      <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} onContentSizeChange={(w) => setAnchoTexto(w)}>
        <Animated.Text style={[style, { transform: [{ translateX: mover }] }]}>{texto}</Animated.Text>
      </ScrollView>
    </View>
  );
};

const ModalActivarAvisos = ({ visible, onCerrar, isDark, onAbrirAjustes }) => {
  const colors = getColors(isDark);
  const propio = sistemaDelUsuario();
  const lista = [...PASOS_AVISOS].sort((a, b) => (a.clave === propio ? -1 : b.clave === propio ? 1 : 0));
  const azul = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Usuarios'];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.background, maxHeight: '85%', alignItems: 'stretch' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={[styles.modalTitle, { color: colors.textMain, flex: 1, textAlign: 'left', marginBottom: 0 }]}>Cómo activar los avisos</Text>
            <TouchableOpacity onPress={onCerrar} accessibilityLabel="Cerrar" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 }}>
              <Feather name="x" size={22} color={colors.textSub} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ width: '100%' }}>
            {onAbrirAjustes ? (
              <View style={{ backgroundColor: colors.cardBg, borderWidth: 2, borderColor: azul.fondo, borderRadius: 20, padding: 14, marginTop: 10 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textMain, marginBottom: 6 }}>Primero: desde Ajustes de la app</Text>
                {['Toca el engrane de arriba a la izquierda.', 'Toca «Avisos bloqueados» y, si te pregunta, elige «Permitir».', 'Si no te pregunta nada, tu teléfono los tiene bloqueados: sigue los pasos de abajo.'].map((p, n) => (
                  <View key={n} style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textSub, width: 16 }}>{n + 1}.</Text>
                    <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.textMain }}>{p}</Text>
                  </View>
                ))}
                <TouchableOpacity onPress={onAbrirAjustes} style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingHorizontal: 16, borderRadius: 999, backgroundColor: azul.fondo }}>
                  <Feather name="settings" size={16} color={azul.texto} />
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: azul.texto }}>Abrir Ajustes</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {lista.map((s, i) => (
              <View key={s.clave} style={{ backgroundColor: colors.cardBg, borderWidth: i === 0 && !onAbrirAjustes ? 2 : 1, borderColor: i === 0 && !onAbrirAjustes ? azul.fondo : colors.cardBorder, borderRadius: 20, padding: 14, marginTop: 10 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textMain, marginBottom: 6 }}>
                  {s.titulo}
                  {i === 0 ? <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSub }}>  · tu dispositivo</Text> : null}
                </Text>
                {s.pasos.map((p, n) => (
                  <View key={n} style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textSub, width: 16 }}>{n + 1}.</Text>
                    <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.textMain }}>{p}</Text>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ==========================================
// LO QUE TE TOCA: la fecha más próxima que el hermano todavía no confirma (predicación, anexo o Cena del Señor)
// ==========================================
const proximaPorConfirmar = async () => {
  const yo = usuarioActivoGlobal;
  if (!yo) return null;
  const hoy = fechaISO(new Date());
  const sinConfirmar = 'estado_confirmacion.is.null,estado_confirmacion.neq.confirmado';
  const [pred, anexo, cena] = await Promise.all([
    supabase.from('programa_servicios').select('id, fecha, horario').ilike('nombre_usuario', yo).gte('fecha', hoy).or(sinConfirmar).order('fecha', { ascending: true }).limit(1),
    supabase.from('anexo_rol').select('id, fecha, lugar').ilike('nombre_usuario', yo).gte('fecha', hoy).or(sinConfirmar).order('fecha', { ascending: true }).limit(1),
    supabase.from('cena_turnos').select('id, fecha, posicion').ilike('nombre_usuario', yo).gte('fecha', hoy).eq('estado', 'invitado').order('fecha', { ascending: true }).limit(1),
  ]);
  const opciones = [];
  const p = (pred.data || [])[0];
  if (p) opciones.push({ clave: `rol-${p.id}`, fecha: p.fecha, titulo: calcularTipo(p.fecha, p.horario) === 'Clase' ? 'Clase' : 'Predicación', detalle: p.horario, categoria: 'Predicaciones', destino: { pantalla: 'MiRol', params: { servicioId: p.id } }, confirmar: async () => (await supabase.rpc('confirmar_servicio', { p_id: p.id })) });
  const a = (anexo.data || [])[0];
  if (a) opciones.push({ clave: `anx-${a.id}`, fecha: a.fecha, titulo: `Anexo de ${a.lugar}`, detalle: horaAnexo(a.fecha, a.lugar), categoria: 'Anexo', destino: { pantalla: 'RolAnexo', params: { anexoId: a.id } }, confirmar: async () => (await supabase.rpc('confirmar_anexo', { p_id: a.id })) });
  const c = (cena.data || [])[0];
  if (c)
    opciones.push({
      clave: `cena-${c.id}`,
      fecha: c.fecha,
      titulo: 'Cena del Señor',
      detalle: c.posicion === 0 ? 'Te invitaron a presidir' : `Te invitaron · posición ${c.posicion}`,
      categoria: 'Cena',
      destino: { pantalla: 'Cena' },
      confirmar: async () => {
        try {
          await responderCena(c.id, 'confirmar');
          return { data: null, error: null };
        } catch (e) {
          return { data: e.message, error: null };
        }
      },
    });
  opciones.sort((x, y) => x.fecha.localeCompare(y.fecha));
  return opciones[0] || null;
};
// Un tono intermedio entre dos colores (para que «Confirma:» no se vea tan oscuro)
const mezclarColor = (a, b, cuanto) => {
  const n = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(n(a, i) * (1 - cuanto) + n(b, i) * cuanto).toString(16).padStart(2, '0')).join('');
};
const TarjetaPorConfirmar = ({ item, isDark, onAbrir, onConfirmada }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][item.categoria];
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const d = new Date(item.fecha + 'T00:00:00');
  const dia = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d.getDay()];
  const confirmar = async () => {
    setEnviando(true);
    setError('');
    const { data, error: e } = await item.confirmar();
    setEnviando(false);
    if (e || data) return setError(data || 'No se pudo confirmar. Revisa tu conexión.');
    mostrarMensaje(`Confirmado: ${item.titulo.toLowerCase().startsWith('cena') ? 'Cena del Señor' : item.titulo}, ${dia.toLowerCase()} ${d.getDate()}`);
    onConfirmada();
  };
  const fechaCorta = `${dia.slice(0, 3).toLowerCase()} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`;
  return (
    <View style={{ marginBottom: 14 }}>
      <TouchableOpacity activeOpacity={0.85} onPress={onAbrir} accessibilityLabel={`Abrir ${item.titulo}`} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 999, paddingLeft: 18, paddingRight: 5, paddingVertical: 4 }}>
        <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? p.fondo : mezclarColor(p.fondo, p.texto, 0.35) }}>Confirma:</Text>
        <TextoQueCorre texto={`${item.titulo} · ${fechaCorta} · ${item.detalle}`} style={{ fontSize: 14, fontWeight: '700', color: colors.textMain }} />
        <TouchableOpacity onPress={confirmar} disabled={enviando} accessibilityLabel={`Confirmar ${item.titulo}`} hitSlop={8} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: p.fondo }}>
          {enviando ? <ActivityIndicator color={p.texto} /> : <Feather name="thumbs-up" size={16} color={p.texto} />}
        </TouchableOpacity>
      </TouchableOpacity>
      {error ? <Text style={{ fontSize: 12.5, color: '#C97A7A', marginTop: 6, marginLeft: 16 }}>{error}</Text> : null}
    </View>
  );
};

// ==========================================
// PANTALLA 1: MENÚ PRINCIPAL
// ==========================================
function MenuPrincipalScreen({ navigation }) {
  const { isDark, toggleTheme } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const cerrarAlerta = () => setAlerta({ ...alerta, visible: false });
  const [mostrarAjustes, setMostrarAjustes] = useState(false);
  const [mostrarAyuda, setMostrarAyuda] = useState(false);
  const [mostrarAvisos, setMostrarAvisos] = useState(false);
  const [hayNotificaciones, setHayNotificaciones] = useState(false);
  const [porConfirmar, setPorConfirmar] = useState(null);
  const [verComoActivar, setVerComoActivar] = useState(false);
  // El ícono de avisos se mueve al abrir la app y cuando llega un aviso nuevo
  const giro = useRef(new Animated.Value(0)).current;
  const avisosAntes = useRef(-1);
  const moverCampana = () => {
    giro.setValue(0);
    const paso = (v) => Animated.timing(giro, { toValue: v, duration: 90, useNativeDriver: Platform.OS !== 'web' });
    Animated.sequence([paso(1), paso(-1), paso(0.7), paso(-0.7), paso(0.35), paso(0)]).start();
  };
  const cargarPorConfirmar = () =>
    proximaPorConfirmar()
      .then(setPorConfirmar)
      .catch(() => setPorConfirmar(null));
  const [avisosPush, setAvisosPush] = useState(estadoAvisos());
  const columnas = useColumnas();
  const esTablet = columnas >= 2;
  const tarjetas = [{ icono: 'smile', titulo: 'Clases de niños y jóvenes', categoria: 'Clases de niños', onPress: () => navigation.navigate('Grupos') }, { icono: 'calendar', titulo: 'Rol de predicaciones y Cena del Señor', categoria: 'Predicaciones', onPress: () => navigation.navigate('Roles') }, { icono: 'heart', titulo: 'Peticiones de oración', categoria: 'Petición', onPress: () => navigation.navigate('Peticiones') }, { icono: 'calendar', titulo: 'Calendario de actividades', categoria: 'Calendario', onPress: () => navigation.navigate('Calendario') }].filter(Boolean);

  useFocusEffect(
    React.useCallback(() => {
      setAvisosPush(estadoAvisos());
      iniciarOneSignal().then(() => setAvisosPush(estadoAvisos()));
      const revisarNotificaciones = async () => {
        const { items, vistas } = await obtenerNotificaciones();
        const sinVer = items.filter((n) => n.accion || !vistas.includes(n.clave)).length;
        setHayNotificaciones(sinVer > 0);
        if (sinVer > 0 && sinVer > avisosAntes.current) moverCampana();
        avisosAntes.current = sinVer;
      };
      revisarNotificaciones();
      cargarPorConfirmar();
      const temporizador = setInterval(revisarNotificaciones, 30000);
      return () => clearInterval(temporizador);
    }, []),
  );

  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    cerrarOneSignal();
        usuarioActivoGlobal = null;
    guardarAccesoGlobal(null);
    navigation.replace('Login');
  };

  const confirmarCerrarSesion = () => {
    setAlerta({
      visible: true,
      titulo: 'Cerrar sesión',
      mensaje: '¿Seguro que quieres cerrar tu sesión?',
      textoConfirmar: 'Sí, cerrar sesión',
      themeColor: '#4A5568',
      onCancelar: cerrarAlerta,
      isDark: isDark,
      onConfirmar: () => {
        cerrarAlerta();
        cerrarSesion();
      },
    });
  };

  const proximamente = (color) => {
    setAlerta({ visible: true, titulo: 'Próximamente', mensaje: 'Esta sección todavía se está construyendo.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: color });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: esTablet ? 1100 : 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => setMostrarAjustes(true)} style={{ padding: 8 }}>
            <Feather name="settings" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 90, height: 64, resizeMode: 'contain' }} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMostrarAvisos(true)} style={{ padding: 8 }} accessibilityLabel="Avisos">
            <Animated.View style={{ transform: [{ rotate: giro.interpolate({ inputRange: [-1, 1], outputRange: ['-16deg', '16deg'] }) }] }}>
              <IconoNotificacion size={28} color={colors.textSub} activo={hayNotificaciones} />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {avisosPush !== 'activo' && avisosPush !== 'no-soportado' && (
          <View style={{ width: '95%', maxWidth: esTablet ? 1100 : 850, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 24, minHeight: 44, paddingVertical: 4, paddingLeft: 18, paddingRight: 5, marginBottom: 14 }}>
            <Feather name="bell-off" size={20} color={colors.textSub} />
            <View style={{ flex: 1, marginLeft: 12, flexDirection: 'row' }}>
              <TextoQueCorre texto={avisosPush === 'pendiente' ? 'Avisos apagados' : avisosPush === 'bloqueado' ? 'Avisos bloqueados' : 'Instala la app para recibir avisos'} style={{ fontSize: 14, fontWeight: '700', color: colors.textMain }} />
            </View>
            {avisosPush === 'pendiente' && (
              <TouchableOpacity onPress={async () => setAvisosPush(await activarAvisos())} style={{ marginLeft: 10, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.textMain }}>
                <Text style={{ color: colors.background, fontWeight: '700', fontSize: 13 }}>Activar</Text>
              </TouchableOpacity>
            )}
            {avisosPush === 'bloqueado' && (
              <TouchableOpacity onPress={() => setVerComoActivar(true)} hitSlop={8} style={{ marginLeft: 10, height: 34, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.textMain }}>
                <Text style={{ color: colors.background, fontWeight: '700', fontSize: 12.5 }}>Cómo activarlos</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {porConfirmar ? (
          <View style={{ width: '95%', maxWidth: esTablet ? 1100 : 850 }}>
            <TarjetaPorConfirmar key={porConfirmar.clave} item={porConfirmar} isDark={isDark} onAbrir={() => navigation.navigate(porConfirmar.destino.pantalla, porConfirmar.destino.params)} onConfirmada={cargarPorConfirmar} />
          </View>
        ) : null}
        <View style={[styles.gruposContainer, { width: '95%', maxWidth: esTablet ? 1100 : 850 }, esTablet ? { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' } : { gap: 12 }]}>
          {tarjetas.map((t, i) => (
            <TarjetaMenu key={t.titulo} {...t} compacta isDark={isDark} columnas={columnas} esUltima={i === tarjetas.length - 1} total={tarjetas.length} />
          ))}
        </View>
      </ScrollView>
      <AlertaPersonalizada {...alerta} />
      <PanelAjustes visible={mostrarAjustes} onCerrar={() => setMostrarAjustes(false)} isDark={isDark} toggleTheme={toggleTheme} onCerrarSesion={confirmarCerrarSesion} onAdmin={() => navigation.navigate('Admin')} onAyuda={() => setMostrarAyuda(true)} />
      <ModalAyuda visible={mostrarAyuda} onCerrar={() => setMostrarAyuda(false)} onNavegar={(pantalla, params) => (pantalla === 'Notificaciones' ? setMostrarAvisos(true) : navigation.navigate(pantalla, params))} isDark={isDark} />
      <PanelNotificaciones visible={mostrarAvisos} onCerrar={() => setMostrarAvisos(false)} onNavegar={(pantalla, params) => navigation.navigate(pantalla, params)} onRevisadas={setHayNotificaciones} isDark={isDark} />
      <ModalActivarAvisos visible={verComoActivar} onCerrar={() => setVerComoActivar(false)} isDark={isDark} onAbrirAjustes={() => { setVerComoActivar(false); setMostrarAjustes(true); }} />
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: MI ROL
// ==========================================
function MiRolScreen({ navigation, route }) {
  // Si se abre desde un aviso, baja hasta esa fecha, la resalta y hace parpadear el botón de confirmar
  const servicioId = route?.params?.servicioId;
  const scrollRolRef = useRef(null);
  const yaDesplazadoRol = useRef(false);
  const listaRolY = useRef(0);
  const mesesY = useRef({});
  const pulso = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!servicioId) return;
    yaDesplazadoRol.current = false;
    const anim = Animated.loop(Animated.sequence([Animated.timing(pulso, { toValue: 1.4, duration: 500, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(pulso, { toValue: 1, duration: 500, useNativeDriver: Platform.OS !== 'web' })]));
    anim.start();
    return () => anim.stop();
  }, [servicioId]);
  const esObjetivo = (item) => !!servicioId && String(item.id) === String(servicioId);
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const [fechas, setFechas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mapaNombres, setMapaNombres] = useState({});
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const cerrarAlerta = () => setAlerta({ ...alerta, visible: false });
  const [mostrarModalApoyo, setMostrarModalApoyo] = useState(false);
  const [itemApoyo, setItemApoyo] = useState(null);
  const [maestrosElegibles, setMaestrosElegibles] = useState([]);
  const [refrescando, setRefrescando] = useState(false);

  const cargarRol = async () => {
    const hoy = fechaISO(new Date());
    const base = () => supabase.from('programa_servicios').select('*').gte('fecha', hoy).order('fecha', { ascending: true });
    let data;
    if (rolUsuarioActivoGlobal === 'administrador') ({ data } = await base());
    else {
      // Sus predicaciones y, si preside, también los servicios que le toca presidir
      const r = await base().or(`nombre_usuario.ilike.${usuarioActivoGlobal},preside.ilike.${usuarioActivoGlobal}`);
      data = r.error ? (await base().ilike('nombre_usuario', usuarioActivoGlobal)).data : r.data;
    }
    const ordenado = (data || []).sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha);
      return parsearHorarioMinutos(a.horario) - parsearHorarioMinutos(b.horario);
    });
    setFechas(ordenado);

    const { data: elegibles } = await supabase.rpc('nombres_publicos');
    const mapa = {};
    (elegibles || []).forEach((m) => {
      mapa[(m.nombre_usuario || '').toLowerCase()] = m.nombre_completo || m.nombre_usuario;
    });
    setMapaNombres(mapa);
    setMaestrosElegibles((elegibles || []).filter((m) => m.elegible_predicaciones));
  };

  useFocusEffect(
    React.useCallback(() => {
      cargarRol().then(() => setCargando(false));
    }, []),
  );

  const onRefresh = React.useCallback(async () => {
    setRefrescando(true);
    await cargarRol();
    setRefrescando(false);
  }, []);

    const confirmarAsistencia = async (item) => {
    const { data: motivo, error } = await supabase.rpc('confirmar_servicio', { p_id: item.id });
    if (error || motivo) {
      setAlerta({ visible: true, titulo: 'No se pudo confirmar', mensaje: motivo || 'Revisa tu conexión e intenta de nuevo.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: '#2C4A73' });
      return;
    }
    setFechas((prev) => prev.map((f) => (f.id === item.id ? { ...f, estado_confirmacion: 'confirmado' } : f)));
  };
  // El administrador confirma por alguien que todavía no tiene la app
  const confirmarPorOtro = (item, esClase) =>
    setAlerta({
      visible: true,
      titulo: 'Confirmar por otro',
      mensaje: `¿Confirmar ${esClase ? 'la clase' : 'la predicación'} de ${nombreEnRol(item, mapaNombres)} del ${formatearFecha(item.fecha).replace(',', '')}?`,
      textoConfirmar: 'Confirmar',
      onCancelar: cerrarAlerta,
      isDark: isDark,
      themeColor: '#2C4A73',
      onConfirmar: () => {
        cerrarAlerta();
        confirmarAsistencia(item);
      },
    });

  const formatearFecha = (fechaTexto) => {
    const fecha = new Date(fechaTexto + 'T00:00:00');
    return fecha.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const enviarSolicitudApoyo = async (item, opciones = {}) => {
    const { destino = null, tipo = null, fechaIntercambioId = null } = opciones;
    const { data: existente } = await supabase.from('solicitudes_sustitucion').select('id').eq('programa_servicio_id', item.id).eq('estado', 'Pendiente');
    if (existente && existente.length > 0) {
      setAlerta({ visible: true, titulo: 'Ya existe', mensaje: 'Ya hay una solicitud de apoyo pendiente para esta fecha.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: '#2C4A73' });
      return;
    }
    const tipoCalc = calcularTipo(item.fecha, item.horario);
    const { error } = await supabase.from('solicitudes_sustitucion').insert([
      {
        mes_anio: formatearFecha(item.fecha),
        titulo_tema: `${tipoCalc} • ${item.horario}`,
        grupo_clase: 'Predicaciones',
        maestro_solicitante: item.nombre_usuario,
        programa_servicio_id: item.id,
        fecha_referencia: item.fecha,
        maestro_destino: destino,
        tipo_intercambio: tipo,
        programa_servicio_id_intercambio: fechaIntercambioId,
      },
    ]);
    if (error) {
      setAlerta({ visible: true, titulo: 'Error', mensaje: error.message, onConfirmar: cerrarAlerta, isDark: isDark });
    } else {
      mostrarMensaje(destino ? 'Tu solicitud se envió a esa persona' : 'Tu solicitud ya está en solicitudes de apoyo');
    }
  };

  // Fechas agrupadas por mes; arriba de cada mes va quien preside la mayoría de sus servicios
  const esAdminRol = rolUsuarioActivoGlobal === 'administrador';
  const yoRol = (usuarioActivoGlobal || '').toLowerCase();
  const esMia = (item) => (item.nombre_usuario || '').toLowerCase() === yoRol;
  const paletaRol = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Predicaciones'];
  const meses = [];
  fechas.forEach((item) => {
    const clave = item.fecha.slice(0, 7);
    let m = meses[meses.length - 1];
    if (!m || m.clave !== clave) {
      const d = new Date(item.fecha + 'T00:00:00');
      m = { clave, nombre: `${NOMBRES_MESES[d.getMonth()].toUpperCase()}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`, items: [] };
      meses.push(m);
    }
    m.items.push(item);
  });
  // Quien preside cambia en domingo: desde ese domingo se muestra la franja con su nombre.
  // Entre semana, si preside otro hermano, se marca en chico en esa fecha.
  let presideActual = null;
  meses.forEach((m) => {
    m.dias = Object.entries(
      m.items.reduce((acc, item) => {
        (acc[item.fecha] = acc[item.fecha] || []).push(item);
        return acc;
      }, {}),
    ).map(([fecha, items]) => {
      const cuenta = {};
      items.forEach((it) => {
        if (it.preside) cuenta[it.preside.toLowerCase()] = (cuenta[it.preside.toLowerCase()] || 0) + 1;
      });
      const delDia = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0] || null;
      const esDomingo = new Date(fecha + 'T00:00:00').getDay() === 0;
      let franja = null;
      if (delDia && (presideActual === null || (esDomingo && delDia !== presideActual))) {
        franja = { preside: delDia, desde: presideActual === null ? null : fecha };
        presideActual = delDia;
      }
      return { fecha, items, franja, actual: presideActual };
    });
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView ref={scrollRolRef} contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }} refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={colors.textSub} />}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>{rolUsuarioActivoGlobal === 'administrador' ? 'Rol de predicaciones' : 'Mi rol'}</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>{rolUsuarioActivoGlobal === 'administrador' ? 'Todas las fechas asignadas' : 'Tus próximas fechas'}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        <View style={{ width: '95%', maxWidth: 850, marginBottom: 15 }}>
          <BotonChico icono="clipboard" texto="Solicitudes de apoyo" categoria="Predicaciones" isDark={isDark} onPress={() => navigation.navigate('Tablon', { soloGrupo: 'Predicaciones' })} />
        </View>

        <View
          style={{ width: '95%', maxWidth: 850 }}
          onLayout={(e) => {
            listaRolY.current = e.nativeEvent.layout.y;
          }}
        >
          {cargando && <Esqueleto isDark={isDark} filas={4} />}
          {!cargando && fechas.length === 0 && (
            <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
              <Feather name="calendar" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
              <Text style={[styles.emptyTitle, { color: colors.textMain }]}>{rolUsuarioActivoGlobal === 'administrador' ? 'Sin fechas programadas' : 'Sin predicaciones por ahora'}</Text>
              <Text style={[styles.emptyText, { color: colors.textSub }]}>{rolUsuarioActivoGlobal === 'administrador' ? 'Cuando subas el rol, aquí aparecerán todas las fechas.' : 'Todavía no estás en el rol de predicaciones. Cuando te asignen una fecha, aquí aparecerá.'}</Text>
            </View>
          )}
          {meses.map((m) => (
            <View
              key={m.clave}
              onLayout={(e) => {
                mesesY.current[m.clave] = e.nativeEvent.layout.y;
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1.2, color: colors.textMain, marginTop: 4, marginBottom: 10 }}>{m.nombre}</Text>
              {m.dias.map(({ fecha, items, franja, actual }) => (
                <React.Fragment key={fecha}>
                  {franja ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: paletaRol.fondo, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16, marginBottom: 12, alignSelf: 'flex-end', maxWidth: '100%' }}>
                      <Feather name="user-check" size={15} color={paletaRol.texto} />
                      <Text style={{ flexShrink: 1, fontSize: 13, fontWeight: '800', color: paletaRol.texto }}>Preside: {nombreEnRol({ nombre_usuario: franja.preside }, mapaNombres)}</Text>
                    </View>
                  ) : null}
                  <View
                    onLayout={(e) => {
                      if (servicioId && !yaDesplazadoRol.current && items.some(esObjetivo) && scrollRolRef.current) {
                        yaDesplazadoRol.current = true;
                        const y = listaRolY.current + (mesesY.current[m.clave] || 0) + e.nativeEvent.layout.y - 10;
                        setTimeout(() => {
                          if (scrollRolRef.current) scrollRolRef.current.scrollTo({ y: Math.max(0, y), animated: true });
                        }, 150);
                      }
                    }}
                    style={{ flexDirection: 'row', marginBottom: 14 }}
                  >
                    <View style={{ width: 56, alignItems: 'center', paddingTop: 14 }}>
                      <Text style={{ fontSize: 21, fontWeight: '700', color: colors.textMain }}>{['D', 'L', 'M', 'M', 'J', 'V', 'S'][new Date(fecha + 'T00:00:00').getDay()]}</Text>
                      <Text style={{ fontSize: 13, color: colors.textSub }}>
                        {new Date(fecha + 'T00:00:00').getDate()} {new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { month: 'short' }).replace('.', '')}
                      </Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: colors.cardBg, borderRadius: 28, borderWidth: 1, borderColor: colors.cardBorder, paddingHorizontal: 16 }}>
                      {items.map((item, idx) => {
                        const tipoCalculado = calcularTipo(item.fecha, item.horario);
                        const esClase = tipoCalculado === 'Clase';
                        const esInvitado = !item.nombre_usuario;
                        const mia = esMia(item);
                        const tintBg = esInvitado ? '#F3E3E3' : esClase ? '#EDF2FA' : '#FBEAE0';
                        const tintText = esInvitado ? '#9A5A5A' : esClase ? '#3A5A8A' : '#A65A2E';
                        // Solo se marca quién preside cuando es distinto al del mes
                        const otroPreside = item.preside && item.preside.toLowerCase() !== actual ? item.preside : null;
                        return (
                          <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, ...(esObjetivo(item) ? { backgroundColor: isDark ? 'rgba(126, 160, 216, 0.18)' : '#EDF2FA', borderRadius: 18, marginHorizontal: -8, paddingHorizontal: 8 } : {}) }}>
                            <View style={{ width: 36, height: 36, borderRadius: 14, backgroundColor: tintBg, alignItems: 'center', justifyContent: 'center' }}>
                              <Feather name={esInvitado ? 'user' : esClase ? 'calendar' : 'mic'} size={16} color={tintText} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 13, color: colors.textMain }}>
                                {item.horario}
                                {esAdminRol || !mia ? ` • ${nombreEnRol(item, mapaNombres)}` : ''}
                              </Text>
                              {item.usuario_original ? <Text style={{ fontSize: 11.5, color: colors.textSub, textDecorationLine: 'line-through', marginTop: 2 }}>{nombreEnRol({ nombre_usuario: item.usuario_original }, mapaNombres)}</Text> : null}
                              {otroPreside ? <Text style={{ fontSize: 11.5, color: colors.textSub, marginTop: 2 }}>Preside: {nombreEnRol({ nombre_usuario: otroPreside }, mapaNombres)}</Text> : null}
                              {esObjetivo(item) && item.estado_confirmacion !== 'confirmado' && mia && <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#9FBCE8' : '#2C4A73', marginTop: 3 }}>Confirma aquí tu asistencia 👉</Text>}
                            </View>
                            {mia
                              ? item.estado_confirmacion !== 'confirmado' && (
                                  <TouchableOpacity onPress={() => confirmarAsistencia(item)} style={{ padding: 6 }}>
                                    <Animated.View style={{ transform: [{ scale: esObjetivo(item) ? pulso : 1 }] }}>
                                      <Feather name="thumbs-up" size={18} color={esObjetivo(item) ? (isDark ? '#9FBCE8' : '#2C4A73') : colors.textSub} />
                                    </Animated.View>
                                  </TouchableOpacity>
                                )
                              : esAdminRol &&
                                !esInvitado &&
                                item.estado_confirmacion !== 'confirmado' && (
                                  <TouchableOpacity onPress={() => confirmarPorOtro(item, esClase)} accessibilityLabel="Confirmar por otro" style={{ padding: 6 }}>
                                    <Feather name="clock" size={16} color="#C9A227" />
                                  </TouchableOpacity>
                                )}
                            {(mia || (esAdminRol && !esInvitado)) && (
                              <TouchableOpacity
                                onPress={() => {
                                  setItemApoyo(item);
                                  setMostrarModalApoyo(true);
                                }}
                                style={{ padding: 6, marginLeft: 2 }}
                              >
                                <Feather name="repeat" size={18} color={colors.textSub} />
                              </TouchableOpacity>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                </React.Fragment>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      <AlertaPersonalizada {...alerta} />
      <ModalSolicitarApoyo
        visible={mostrarModalApoyo}
        maestrosElegibles={maestrosElegibles}
        usuarioPropio={usuarioActivoGlobal}
        isDark={isDark}
        onCancelar={() => setMostrarModalApoyo(false)}
        item={itemApoyo}
        onConfirmar={async (opciones) => {
          setMostrarModalApoyo(false);
          await enviarSolicitudApoyo(itemApoyo, opciones);
        }}
      />
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA 1b: GRUPOS (clases de niños)
// ==========================================
// Ventana de clases: cada quien ve lo del mes en curso y lo del próximo (se habilita un mes antes)
const finDeVentana = () => {
  const h = new Date();
  return fechaISO(new Date(h.getFullYear(), h.getMonth() + 2, 0));
};
const inicioDeMesActual = () => {
  const h = new Date();
  return fechaISO(new Date(h.getFullYear(), h.getMonth(), 1));
};
const nombreEquipo = (equipo) => {
  const n = String(equipo || '')
    .replace(/^\s*(equipo|eq)\.?\s*/i, '')
    .trim();
  return n ? `Equipo ${n}` : null;
};

function GruposScreen({ navigation, route }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
    const anchoMax = columnas >= 2 ? 1100 : 850;
  const esAdmin = puedeArea('ninos');
  const yo = (usuarioActivoGlobal || '').toLowerCase();
  // Si viene un mes, es la vista de ese mes: todos sus grupos (coordinadores y vista de administrador)
  const mesVista = route?.params?.mes || null;
  const [misClases, setMisClases] = useState([]);
  const [filasMes, setFilasMes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mapaNombres, setMapaNombres] = useState({});
  const [listaJovenes, setListaJovenes] = useState(false);
  useEffect(() => {
    cargarMapaNombres().then(setMapaNombres);
  }, []);
  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u);

  useFocusEffect(
    React.useCallback(() => {
      (async () => {
        if (mesVista) {
          const { data } = await supabase.from('clases_asignadas').select('fecha, grupo, mes_anio, coordinador, nombre_usuario, usuario_original, equipo').eq('mes_anio', mesVista).range(0, 999);
          setFilasMes(data || []);
        } else {
          // Tus clases y lo que coordinas, solo del mes en curso y del próximo
          let consulta = supabase.from('clases_asignadas').select('fecha, grupo, mes_anio, coordinador, nombre_usuario, equipo').gte('fecha', inicioDeMesActual()).lte('fecha', finDeVentana()).order('fecha', { ascending: true }).range(0, 999);
          if (!esAdmin) consulta = consulta.or(`nombre_usuario.ilike.${usuarioActivoGlobal},coordinador.ilike.${usuarioActivoGlobal}`);
          const { data } = await consulta;
          setMisClases(data || []);
        }
        setCargando(false);
      })();
    }, [mesVista]),
  );

  // Al tocar una tarjeta se abre solo ese mes: sus clases (con temario) o sus domingos
  const abrirGrupo = async (g, mesAnio) => {
    if (GRUPOS_INFO[g] && GRUPOS_INFO[g].temario) {
      const { data } = await supabase.from('temas_mensuales').select('*').ilike('mes_anio', mesAnio).limit(1);
      const tema = (data && data[0]) || { id: null, titulo_tema: mesAnio, mes_anio: mesAnio };
      return navigation.navigate('Clases', { tema, grupo: g });
    }
    return navigation.navigate('Domingos', { grupo: g, mes: mesAnio });
  };

  // Tarjetas: un grupo por mes donde das clase, y un equipo por mes que coordinas (con la etiqueta «Coordinas»)
  const tarjetas = [];
  const hoy = fechaISO(new Date());
  misClases.forEach((a) => {
    const mia = (a.nombre_usuario || '').toLowerCase() === yo;
    const coordino = (a.coordinador || '').toLowerCase() === yo;
    if (mia && a.fecha >= hoy && !tarjetas.some((t) => t.clave === `${a.mes_anio}|${a.grupo}`)) {
      tarjetas.push({ clave: `${a.mes_anio}|${a.grupo}`, fecha: a.fecha, icono: (GRUPOS_INFO[a.grupo] || {}).icono || 'smile', titulo: a.grupo, subtitulo: a.mes_anio, detalle: a.coordinador && !coordino ? `Coordina: ${nombreDe(a.coordinador)}` : null, categoria: a.grupo, onPress: () => abrirGrupo(a.grupo, a.mes_anio) });
    }
    if ((coordino || esAdmin) && !tarjetas.some((t) => t.clave === `coord|${a.mes_anio}`)) {
      tarjetas.push({ clave: `coord|${a.mes_anio}`, fecha: a.fecha, icono: 'users', titulo: nombreEquipo(a.equipo) || 'Tu equipo', subtitulo: a.mes_anio, detalle: coordino ? 'Todos los grupos del mes' : a.coordinador ? `Coordina: ${nombreDe(a.coordinador)}` : 'Todos los grupos del mes', etiqueta: coordino ? 'Coordinas' : null, categoria: 'Clases de niños', onPress: () => navigation.push('Grupos', { mes: a.mes_anio }) });
    }
  });
  tarjetas.sort((x, y) => (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0));
  if (puedeArea('jovenes')) tarjetas.push({ clave: 'jovenes', icono: 'user-check', titulo: 'Clase de jóvenes', subtitulo: 'Toma de lista de asistencia', categoria: 'Jóvenes', onPress: () => setListaJovenes(true) });

  // Vista de un mes: cada grupo con quién está asignado
  const asignadosA = (g) => {
    const nombres = [];
    filasMes
      .filter((r) => r.grupo === g)
      .forEach((r) => {
        const n = nombreDe(r.usuario_original || r.nombre_usuario);
        if (!nombres.includes(n)) nombres.push(n);
      });
    return nombres.length > 0 ? `Asignado a: ${nombres.join(', ')}` : 'Sin asignar';
  };
  const gruposDelMes = ORDEN_GRUPOS.map((g) => ({ icono: GRUPOS_INFO[g].icono, titulo: g, subtitulo: `${GRUPOS_INFO[g].turno} • ${GRUPOS_INFO[g].edades}`, detalle: asignadosA(g), categoria: g, onPress: () => abrirGrupo(g, mesVista) }));
  const filaConDatos = filasMes.find((r) => r.coordinador || r.equipo) || {};
  const subtituloMes = [nombreEquipo(filaConDatos.equipo), filaConDatos.coordinador ? `Coordina: ${nombreDe(filaConDatos.coordinador)}` : null].filter(Boolean).join(' • ') || 'Todos los grupos del mes';
  const lista = mesVista ? gruposDelMes : tarjetas;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: anchoMax, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, flexDirection: 'row', alignItems: 'center' }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>{mesVista || 'Clases de niños y jóvenes'}</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>{mesVista ? subtituloMes : 'Selecciona el grupo a impartir'}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        <View style={{ width: '95%', maxWidth: anchoMax, flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 15 }}>
          {esAdmin && !mesVista ? <BotonChico icono="toggle-left" texto="Vista de administrador" neutro isDark={isDark} onPress={() => navigation.replace('VistaAdmin')} /> : null}
          <BotonChico icono="clipboard" texto="Solicitudes de apoyo" categoria="Clases de niños" isDark={isDark} onPress={() => navigation.navigate('Tablon', { excluirGrupo: 'Predicaciones' })} />
          <BotonChico icono="music" texto="Coritos" categoria="Coritos" isDark={isDark} onPress={() => navigation.navigate('Coritos')} />
        </View>
        {cargando ? (
          <ActivityIndicator size="large" color={colors.textSub} style={{ marginTop: 30 }} />
        ) : !mesVista && tarjetas.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, width: '95%', maxWidth: anchoMax }]}>
            <Feather name="calendar" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
            <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Sin clases por ahora</Text>
            <Text style={[styles.emptyText, { color: colors.textSub }]}>Un mes antes de que te toque, aquí aparecerán tus grupos y sus temas.</Text>
          </View>
        ) : (
          <View style={[styles.gruposContainer, { width: '95%', maxWidth: anchoMax }, columnas >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }]}>
            {lista.map((g, i, arr) => (
              <TarjetaMenu key={g.clave || g.titulo} {...g} isDark={isDark} columnas={columnas} esUltima={i === arr.length - 1} total={arr.length} />
            ))}
          </View>
        )}
      </ScrollView>
      <ModalAsistenciaJovenes visible={listaJovenes} onCerrar={() => setListaJovenes(false)} isDark={isDark} />
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: VISTA DE ADMINISTRADOR (rol de clases por año y mes)
// ==========================================
function VistaAdminScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const [meses, setMeses] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mapaNombres, setMapaNombres] = useState({});
  useEffect(() => {
    cargarMapaNombres().then(setMapaNombres);
  }, []);
  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('clases_asignadas').select('fecha, mes_anio, coordinador, equipo').gte('fecha', inicioDeMesActual()).order('fecha', { ascending: true }).range(0, 4999);
      const porMes = [];
      (data || []).forEach((r) => {
        let m = porMes.find((x) => x.mes_anio === r.mes_anio);
        if (!m) {
          m = { mes_anio: r.mes_anio, fecha: parsearMesAnio(r.mes_anio), equipo: null, coordinador: null };
          porMes.push(m);
        }
        if (!m.equipo && r.equipo) m.equipo = r.equipo;
        if (!m.coordinador && r.coordinador) m.coordinador = r.coordinador;
      });
      setMeses(porMes.filter((m) => m.fecha));
      setCargando(false);
    })();
  }, []);

  const anios = [...new Set(meses.map((m) => m.fecha.getFullYear()))];
  const hoy = new Date();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Grupos'))} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Vista de administrador</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>Rol de clases por mes</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 15 }}>
          <BotonChico icono="toggle-right" texto="Vista de administrador" categoria="Usuarios" isDark={isDark} onPress={() => navigation.replace('Grupos')} />
        </View>
        {cargando ? (
          <ActivityIndicator size="large" color={colors.textSub} style={{ marginTop: 30 }} />
        ) : meses.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, width: '95%', maxWidth: 850 }]}>
            <Feather name="calendar" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
            <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Aún no hay rol de clases</Text>
            <Text style={[styles.emptyText, { color: colors.textSub }]}>Cuando subas el rol, aquí verás cada mes con su equipo.</Text>
          </View>
        ) : (
          anios.map((anio) => (
            <View key={anio} style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850 }}>
              <Text style={{ fontSize: 26, fontWeight: '800', color: colors.textMain, marginTop: 6, marginBottom: 12, marginLeft: 4 }}>{anio}</Text>
              <View style={columnas >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {meses
                  .filter((m) => m.fecha.getFullYear() === anio)
                  .map((m) => (
                    <TarjetaLista key={m.mes_anio} icono="calendar" titulo={NOMBRES_MESES[m.fecha.getMonth()]} subtitulo={nombreEquipo(m.equipo) || 'Equipo sin número'} etiqueta={m.fecha.getFullYear() === hoy.getFullYear() && m.fecha.getMonth() === hoy.getMonth() ? 'Este mes' : null} asignado={m.coordinador ? `Coordina: ${nombreDe(m.coordinador)}` : null} categoria="Clases de niños" isDark={isDark} ancho={columnas >= 2 ? '48.5%' : '100%'} onPress={() => navigation.push('Grupos', { mes: m.mes_anio })} />
                  ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
// ==========================================
// CENA DEL SEÑOR (1 preside y 6 sirven la mesa)
// ==========================================
// Domingo que se está organizando: el próximo (si hoy es domingo, hoy)
const proximoDomingo = () => {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return fechaISO(d);
};
// Por dónde reparte cada posición: lado del pasillo, hilera donde empieza y hacia dónde avanza
const RECORRIDO_CENA = {
  1: { lado: 'izq', fila: 15, hasta: 13 },
  2: { lado: 'der', fila: 11, hasta: 13 },
  3: { lado: 'izq', fila: 5, hasta: 7 },
  4: { lado: 'der', fila: 10, hasta: 8 },
  5: { lado: 'izq', fila: 4, hasta: 2 },
  6: { lado: 'der', fila: 1, hasta: 3 },
};
const responderCena = async (turnoId, respuesta) => {
  const { data, error } = await supabase.functions.invoke('cena', { body: { accion: 'responder', turno_id: turnoId, respuesta } });
  if (error || (data && data.error)) throw new Error((data && data.error) || (error && error.message) || 'Error');
  return data;
};
const fechaLargaCena = (iso) => {
  const t = new Date(iso + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// Botones «Confirmar» y «No puedo» de una invitación (en avisos y en la pantalla de la Cena)
const AccionesCena = ({ turno, isDark, onHecho }) => {
  const [enviando, setEnviando] = useState(false);
  const responderInvitacion = async (respuesta) => {
    setEnviando(true);
    try {
      await responderCena(turno, respuesta);
      onHecho(respuesta);
    } catch (e) {
      setEnviando(false);
      if (typeof window !== 'undefined' && window.alert) window.alert('No se pudo enviar tu respuesta: ' + e.message);
    }
  };
  if (enviando) return <ActivityIndicator style={{ marginTop: 10, alignSelf: 'flex-start' }} color={getColors(isDark).textSub} />;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
      <BotonChico icono="check" texto="Confirmar" categoria="Cena" isDark={isDark} onPress={() => responderInvitacion('confirmar')} />
      <BotonChico icono="x" texto="No puedo" neutro isDark={isDark} onPress={() => responderInvitacion('declinar')} />
    </View>
  );
};

// Diagrama del salón con el recorrido de una posición: un punto sale del frente y recorre su hilera
// Con «todas» (administradores) se puede tocar cualquier número para ver su recorrido, uno a la vez
const DiagramaCena = ({ posicion, isDark, todas = false }) => {
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Cena'];
  const avance = useRef(new Animated.Value(0)).current;
  const [elegida, setElegida] = useState(1);
  const W = 300;
  const FILA0 = 92;
  const PASO = 21;
  const H = FILA0 + 14 * PASO + 12;
  const xCirculo = { 5: 30, 3: 72, 1: 114, 2: 186, 4: 228, 6: 270 };
  const yFila = (f) => FILA0 + (f - 1) * PASO;
  const visibles = todas ? [elegida] : RECORRIDO_CENA[posicion] ? [posicion] : [];
  useEffect(() => {
    if (!visibles.length) return undefined;
    avance.setValue(0);
    const animacion = Animated.loop(Animated.sequence([Animated.timing(avance, { toValue: 1, duration: 5000, useNativeDriver: false }), Animated.delay(900), Animated.timing(avance, { toValue: 0, duration: 0, useNativeDriver: false })]));
    animacion.start();
    return () => animacion.stop();
  }, [posicion, todas, elegida]);
  if (!visibles.length) return null;
  const radio = 8;
  // Cada recorrido se dibuja desde su hilera: sale hacia su lado del pasillo y avanza 2 hileras en su dirección
  const trazos = visibles.map((p) => {
    const r = RECORRIDO_CENA[p];
    const izq = r.lado === 'izq';
    const puntos = [
      [izq ? 134 : 166, yFila(r.fila)],
      [izq ? 96 : 204, yFila(r.fila)],
      [izq ? 96 : 204, yFila(r.hasta)],
    ];
    // Reparte el tiempo de la animación según lo largo de cada tramo
    const largos = puntos.slice(1).map((q, i) => Math.abs(q[0] - puntos[i][0]) + Math.abs(q[1] - puntos[i][1]));
    const total = largos.reduce((a, b) => a + b, 0) || 1;
    const entradas = [0];
    largos.forEach((l) => entradas.push(entradas[entradas.length - 1] + l / total));
    entradas[entradas.length - 1] = 1;
    const fin = puntos[puntos.length - 1];
    return {
      p,
      fila: r.fila,
      x: avance.interpolate({ inputRange: entradas, outputRange: puntos.map((q) => q[0] - radio) }),
      y: avance.interpolate({ inputRange: entradas, outputRange: puntos.map((q) => q[1] - radio) }),
      camino: puntos.map((q, i) => `${i === 0 ? 'M' : 'L'}${q[0]} ${q[1]}`).join(' '),
      flecha: r.hasta < r.fila ? `M${fin[0] - 6} ${fin[1] + 7} L${fin[0]} ${fin[1]} L${fin[0] + 6} ${fin[1] + 7}` : `M${fin[0] - 6} ${fin[1] - 7} L${fin[0]} ${fin[1]} L${fin[0] + 6} ${fin[1] - 7}`,
    };
  });
  const filasDeSalida = trazos.map((t) => t.fila);
  return (
    <View style={{ alignSelf: 'center', width: W, height: H, marginVertical: 8 }}>
      <Svg width={W} height={H}>
        {trazos.map((t) => (
          <React.Fragment key={t.p}>
            <Path d={t.camino} stroke={paleta.fondo} strokeWidth={3} fill="none" strokeLinejoin="round" />
            <Path d={t.flecha} stroke={paleta.fondo} strokeWidth={3} fill="none" strokeLinecap="round" />
          </React.Fragment>
        ))}
      </Svg>
      {/* Mesa al frente */}
      <View style={{ position: 'absolute', left: 120, top: 0, width: 60, height: 22, borderRadius: 6, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 10, color: colors.textSub }}>Mesa</Text>
      </View>
      {/* Las 6 posiciones al frente (el administrador puede tocarlas) */}
      {Object.entries(xCirculo).map(([p, cx]) => {
        const n = Number(p);
        const mio = visibles.includes(n);
        const circulo = (
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: mio ? paleta.fondo : 'transparent', borderWidth: 1.5, borderColor: mio ? paleta.fondo : colors.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: mio ? paleta.texto : colors.textSub }}>{p}</Text>
          </View>
        );
        const lugar = { position: 'absolute', left: cx - 21, top: 16, width: 42, height: 44, alignItems: 'center', justifyContent: 'center' };
        return todas ? (
          <TouchableOpacity key={p} activeOpacity={0.7} onPress={() => setElegida(n)} accessibilityLabel={`Ver el recorrido de la posición ${p}`} style={lugar}>
            {circulo}
          </TouchableOpacity>
        ) : (
          <View key={p} style={lugar}>
            {circulo}
          </View>
        );
      })}
      {/* Hileras de bancas */}
      {Array.from({ length: 15 }, (_, i) => i + 1).map((f) => (
        <Text key={f} style={{ position: 'absolute', left: 140, top: yFila(f) - 8, width: 20, textAlign: 'center', fontSize: 11, fontWeight: filasDeSalida.includes(f) ? '800' : '500', color: filasDeSalida.includes(f) ? colors.textMain : colors.textSub }}>
          {f}
        </Text>
      ))}
      {trazos.map((t) => (
        <Animated.View key={t.p} style={{ position: 'absolute', left: 0, top: 0, width: radio * 2, height: radio * 2, borderRadius: radio, backgroundColor: paleta.texto, borderWidth: 3, borderColor: paleta.fondo, transform: [{ translateX: t.x }, { translateY: t.y }] }} />
      ))}
    </View>
  );
};

// ==========================================
// PANTALLA: ROLES (predicaciones y Cena del Señor)
// ==========================================
function RolesScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const anchoMax = columnas >= 2 ? 1100 : 850;
  const tarjetas = [
    { icono: 'calendar', titulo: 'Rol de predicaciones', categoria: 'Predicaciones', onPress: () => navigation.navigate('MiRol') },
    { icono: 'cena', titulo: 'Rol de la Cena del Señor', categoria: 'Cena', onPress: () => navigation.navigate('Cena') },
    { icono: 'map-pin', titulo: 'Rol del anexo', categoria: 'Anexo', onPress: () => navigation.navigate('RolAnexo') },
  ];
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: anchoMax, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Roles</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>Predicaciones, Cena del Señor y anexo</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        <View style={[styles.gruposContainer, { width: '95%', maxWidth: anchoMax }, columnas >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }]}>
          {tarjetas.map((t, i, arr) => (
            <TarjetaMenu key={t.titulo} {...t} isDark={isDark} columnas={columnas >= 2 ? 2 : 1} esUltima={i === arr.length - 1} total={arr.length} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: ROL DE LA CENA DEL SEÑOR (semana a semana)
// ==========================================
function CenaScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const { width: anchoCena } = useWindowDimensions();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Cena'];
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const yo = (usuarioActivoGlobal || '').toLowerCase();
  const domingo = proximoDomingo();
  const [turnos, setTurnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [eligiendo, setEligiendo] = useState(null);
  const [cambiando, setCambiando] = useState(null); // turno confirmado que el administrador va a cambiar
  const [elegibles, setElegibles] = useState([]);
  const [asignando, setAsignando] = useState(false);
  const [mapaNombres, setMapaNombres] = useState({});
  const [alerta, setAlerta] = useState({ visible: false });
  const cerrarAlerta = () => setAlerta({ visible: false });
  const [abierto, setAbierto] = useState(null); // invitado pendiente que el administrador tocó
  const [presideServicio, setPresideServicio] = useState(false); // quien preside los servicios de ese domingo también ve el rol
  useEffect(() => {
    cargarMapaNombres().then(setMapaNombres);
  }, []);
  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u);

  const cargar = async () => {
    const { data } = await supabase.from('cena_turnos').select('*').eq('fecha', domingo).in('estado', ['invitado', 'confirmado']).order('posicion', { ascending: true });
    setTurnos(data || []);
    const { data: servicios } = await supabase.from('programa_servicios').select('preside').eq('fecha', domingo);
    setPresideServicio((servicios || []).some((r) => (r.preside || '').toLowerCase() === yo));
    setCargando(false);
  };
  useFocusEffect(
    React.useCallback(() => {
      cargar();
    }, []),
  );

  const miTurno = turnos.find((t) => (t.nombre_usuario || '').toLowerCase() === yo);
  const confirmado = miTurno && miTurno.estado === 'confirmado';
  const verRol = esAdmin || confirmado || presideServicio;
  // El administrador y quien preside los servicios de ese domingo ven también el diagrama (solo el administrador puede cambiar algo)
  const verTodo = esAdmin || presideServicio;
  // El botón + para asignar a mano se habilita el sábado desde las 12:00 (y el domingo)
  const ahora = new Date();
  const puedeAsignar = esAdmin && ((ahora.getDay() === 6 && ahora.getHours() >= 12) || ahora.getDay() === 0);
  // El mismo día de la Cena solo el administrador puede hacer cambios
  const bloqueadoHoy = !esAdmin && domingo === fechaISO(ahora);
  const turnoDe = (p) => turnos.find((t) => t.posicion === p);

  const abrirAsignar = async (posicion, turnoActual = null) => {
    setCambiando(turnoActual);
    setEligiendo(posicion);
    const { data } = await supabase.from('maestros').select('nombre_usuario, nombre_completo, elegible_presidir, elegible_mesa').order('nombre_completo', { ascending: true });
    const confirmados = turnos.filter((t) => t.estado === 'confirmado').map((t) => (t.nombre_usuario || '').toLowerCase());
    setElegibles((data || []).filter((m) => (posicion === 0 ? m.elegible_presidir : m.elegible_mesa) && !confirmados.includes((m.nombre_usuario || '').toLowerCase())));
  };
  const asignar = async (persona) => {
    setAsignando(true);
    const { data, error } = await supabase.functions.invoke('cena', { body: { accion: 'asignar', fecha: domingo, posicion: eligiendo, nombre_usuario: persona.nombre_usuario, cambiar: !!cambiando } });
    setAsignando(false);
    setEligiendo(null);
    if (error || (data && data.error)) return setAlerta({ visible: true, titulo: 'No se pudo asignar', mensaje: (data && data.error) || error.message, onConfirmar: cerrarAlerta, isDark });
    cargar();
  };

  // Quien ya confirmó y después no puede: libera su lugar y la app invita al siguiente
  const cancelarMiLugar = () =>
    setAlerta({
      visible: true,
      titulo: '¿Ya no puedes apoyar?',
      mensaje: 'Se liberará tu lugar y la app invitará a otro hermano.',
      textoConfirmar: 'Liberar mi lugar',
      onCancelar: cerrarAlerta,
      isDark,
      themeColor: '#C97A7A',
      onConfirmar: async () => {
        cerrarAlerta();
        const { data, error } = await supabase.functions.invoke('cena', { body: { accion: 'cancelar', turno_id: miTurno.id } });
        if (error || (data && data.error)) return setTimeout(() => setAlerta({ visible: true, titulo: 'No se pudo', mensaje: (data && data.error) || error.message, onConfirmar: cerrarAlerta, isDark }), 300);
        cargar();
      },
    });
  // El administrador responde por un invitado que todavía no tiene la app
  const responderPorOtro = async (t, respuesta) => {
    const { data, error } = await supabase.functions.invoke('cena', { body: { accion: 'responder', turno_id: t.id, respuesta } });
    setAbierto(null);
    if (error || (data && data.error)) return setAlerta({ visible: true, titulo: 'No se pudo', mensaje: (data && data.error) || error.message, onConfirmar: cerrarAlerta, isDark });
    cargar();
  };
  const noPuede = (t) =>
    setAlerta({
      visible: true,
      titulo: '¿No puede apoyar?',
      mensaje: `Se marcará que ${nombreDe(t.nombre_usuario)} no puede y la app invitará a otro hermano.`,
      textoConfirmar: 'Sí, no puede',
      onCancelar: cerrarAlerta,
      isDark,
      themeColor: '#C97A7A',
      onConfirmar: () => {
        cerrarAlerta();
        responderPorOtro(t, 'declinar');
      },
    });
  const tarjeta = { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, padding: 20, marginBottom: 14 };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 30, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Cena del Señor</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        <View style={{ width: '95%', maxWidth: 850 }}>
          {cargando ? (
            <Esqueleto isDark={isDark} filas={3} conFecha={false} />
          ) : (
            <>
              {/* Invitación pendiente */}
              {miTurno && miTurno.estado === 'invitado' ? (
                <View style={tarjeta}>
                  <Feather name="mail" size={22} color={paleta.fondo} />
                  <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textMain, marginTop: 8 }}>Te invitamos a apoyar en la Cena del Señor</Text>
                  <Text style={{ fontSize: 14, color: colors.textSub, marginTop: 4 }}>
                    {miTurno.posicion === 0 ? 'Para presidir' : `Para servir la mesa (posición ${miTurno.posicion})`} • {fechaLargaCena(domingo)}
                  </Text>
                  {bloqueadoHoy ? (
                    <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 10 }}>Hoy ya no se pueden hacer cambios. Avísale a un administrador.</Text>
                  ) : (
                    <AccionesCena turno={miTurno.id} isDark={isDark} onHecho={() => cargar()} />
                  )}
                </View>
              ) : null}

              {/* Quien no está programado esta semana */}
              {!verRol && !(miTurno && miTurno.estado === 'invitado') ? (
                <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                  <View style={{ marginBottom: 15 }}>
                    <IconoCena size={40} color={colors.textSub} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.textMain }]}>No estás programado esta semana</Text>
                  <Text style={[styles.emptyText, { color: colors.textSub }]}>Cuando te inviten a apoyar en la Cena del Señor, aquí verás tu lugar y cómo repartir.</Text>
                </View>
              ) : null}

              {/* Tu parte (confirmado) */}
              {confirmado ? (
                <View style={tarjeta}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, letterSpacing: 1 }}>TU PARTE</Text>
                  {miTurno.posicion === 0 ? (
                    <>
                      <Text style={{ fontSize: 19, fontWeight: '800', color: colors.textMain, marginTop: 6 }}>Presides la Cena del Señor</Text>
                    </>
                  ) : (
                    <>
                      <Text style={{ fontSize: 19, fontWeight: '800', color: colors.textMain, marginTop: 6 }}>Sirves en la posición {miTurno.posicion}</Text>
                      <DiagramaCena posicion={miTurno.posicion} isDark={isDark} />
                    </>
                  )}
                </View>
              ) : null}

              {/* Rol de la semana: los participantes confirmados lo ven; el administrador ve también quién está pendiente */}
              <View style={verTodo && anchoCena >= 760 ? { flexDirection: 'row', alignItems: 'flex-start', gap: 14 } : null}>
              {verRol ? (
                <View style={[tarjeta, verTodo && anchoCena >= 760 ? { flex: 1 } : null]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, letterSpacing: 1, marginBottom: 6 }}>{`Rol del ${fechaLargaCena(domingo).replace(',', '')}`.toUpperCase()}</Text>
                  {[0, 1, 2, 3, 4, 5, 6].map((p) => {
                    const t = turnoDe(p);
                    const listo = t && t.estado === 'confirmado';
                    // Invitado sin responder: el administrador ve su nombre opaco; los demás ven «Por confirmar»
                    const pendiente = !listo && esAdmin && !!t;
                    const texto = listo || pendiente ? nombreDe(t.nombre_usuario) : 'Por confirmar';
                    return (
                      <View key={p} style={{ borderTopWidth: p === 0 ? 0 : 1, borderTopColor: colors.cardBorder }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: listo ? paleta.fondo : 'transparent', borderWidth: 1.5, borderColor: listo ? paleta.fondo : colors.cardBorder, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>{p === 0 ? <Feather name="book-open" size={15} color={listo ? paleta.texto : colors.textSub} /> : <Text style={{ fontWeight: '700', color: listo ? paleta.texto : colors.textSub }}>{p}</Text>}</View>
                          <TouchableOpacity disabled={!pendiente} activeOpacity={0.7} onPress={() => setAbierto(abierto === t.id ? null : t.id)} accessibilityLabel={pendiente ? `Responder por ${texto}` : undefined} style={{ flex: 1 }}>
                            {p === 0 ? <Text style={{ fontSize: 12, color: colors.textSub }}>Preside</Text> : null}
                            <Text style={{ fontSize: 15, fontWeight: listo || pendiente ? '700' : '500', color: listo || pendiente ? colors.textMain : colors.textSub, fontStyle: listo || pendiente ? 'normal' : 'italic', opacity: pendiente ? (isDark ? 0.6 : 0.45) : 1 }}>{texto}</Text>
                          </TouchableOpacity>
                          {pendiente ? (
                            <TouchableOpacity onPress={() => setAbierto(abierto === t.id ? null : t.id)} accessibilityLabel={abierto === t.id ? 'Cerrar opciones' : `Responder por ${texto}`} style={{ padding: 8, marginRight: puedeAsignar ? 4 : -8 }}>
                              <Feather name={abierto === t.id ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSub} />
                            </TouchableOpacity>
                          ) : null}
                          {listo ? <IconoCheck size={22} color={isDark ? '#8FC79F' : '#6FA884'} /> : null}
                          {listo && esAdmin ? (
                            <TouchableOpacity onPress={() => abrirAsignar(p, t)} accessibilityLabel={`Cambiar a ${texto}`} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}>
                              <Feather name="edit-2" size={14} color={colors.textSub} />
                            </TouchableOpacity>
                          ) : null}
                          {listo && miTurno && t.id === miTurno.id && !bloqueadoHoy ? (
                            <TouchableOpacity onPress={cancelarMiLugar} accessibilityLabel="Ya no puedo" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 2, marginRight: -8 }}>
                              <Feather name="x-circle" size={22} color="#C97A7A" />
                            </TouchableOpacity>
                          ) : null}
                          {puedeAsignar && !listo ? (
                            <TouchableOpacity onPress={() => abrirAsignar(p)} accessibilityLabel="Asignar" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: paleta.fondo, alignItems: 'center', justifyContent: 'center' }}>
                              <Feather name="plus" size={20} color={paleta.texto} />
                            </TouchableOpacity>
                          ) : null}
                        </View>
                        {pendiente && abierto === t.id ? (
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingLeft: 46, paddingBottom: 12 }}>
                            <TouchableOpacity onPress={() => responderPorOtro(t, 'confirmar')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: paleta.fondo }}>
                              <Feather name="check" size={15} color={paleta.texto} />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: paleta.texto }}>Confirmar por él</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => noPuede(t)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: '#C97A7A' }}>
                              <Feather name="x" size={15} color="#C97A7A" />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#C97A7A' }}>No puede</Text>
                            </TouchableOpacity>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : null}
              {/* El administrador y quien preside ven el diagrama con los 6 recorridos */}
              {verTodo ? (
                <View style={[tarjeta, anchoCena >= 760 ? { width: 348 } : null]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, letterSpacing: 1 }}>CÓMO SE REPARTE</Text>
                  <Text style={{ fontSize: 14, color: colors.textSub, marginTop: 4 }}>Toca un número para ver su recorrido.</Text>
                  <DiagramaCena todas isDark={isDark} />
                </View>
              ) : null}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Lista para asignar a mano */}
      <Modal visible={eligiendo !== null} transparent animationType="fade" onRequestClose={() => setEligiendo(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, maxHeight: '80%' }]}>
            <Text style={[styles.modalTitle, { color: colors.textMain }]}>{cambiando ? `Cambiar a ${nombreDe(cambiando.nombre_usuario)}` : eligiendo === 0 ? 'Quién preside' : `Posición ${eligiendo}`}</Text>
            <Text style={[styles.modalMessage, { color: colors.textSub }]}>{cambiando ? `Elige quién ${eligiendo === 0 ? 'presidirá' : `servirá en la posición ${eligiendo}`}. Quedará confirmado y a los dos les llegará un aviso.` : 'Elige a un hermano elegible. Quedará confirmado y le llegará un aviso.'}</Text>
            {asignando ? (
              <ActivityIndicator color={colors.textSub} style={{ marginVertical: 20 }} />
            ) : (
              <ScrollView style={{ maxHeight: 360, width: '100%' }}>
                {elegibles.length === 0 ? (
                  <Text style={{ color: colors.textSub, textAlign: 'center', marginVertical: 20 }}>No hay hermanos elegibles disponibles.</Text>
                ) : (
                  elegibles.map((m) => (
                    <TouchableOpacity key={m.nombre_usuario} onPress={() => asignar(m)} style={{ paddingVertical: 12, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: colors.cardBorder }}>
                      <Text style={{ color: colors.textMain, fontSize: 15 }}>{ponerMayusculas(m.nombre_completo || m.nombre_usuario)}</Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            )}
            <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: colors.cardBorder, marginTop: 14, alignSelf: 'stretch' }]} onPress={() => setEligiendo(null)}>
              <Text style={[styles.modalCancelText, { color: colors.textSub }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <AlertaPersonalizada {...alerta} />
    </SafeAreaView>
  );
}
// ==========================================
// PANTALLA: NOTIFICACIONES
// ==========================================
function NotificacionesScreen({ navigation }) {
  const [vistasPrevias, setVistasPrevias] = useState([]);
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    (async () => {
      const { items, vistas } = await obtenerNotificaciones();
      setVistasPrevias(vistas);
      await marcarNotificacionesVistas(items);
      const nuevas = items.filter((n) => n.accion || n.abierta || !vistas.includes(n.clave));
      const yaVistas = items.filter((n) => !n.accion && !n.abierta && vistas.includes(n.clave));
      setSolicitudes([...nuevas, ...yaVistas]);
      setCargando(false);
    })();
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Notificaciones</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        <View style={{ width: '95%', maxWidth: 850, paddingTop: 20 }}>
          {cargando ? (
            <ActivityIndicator color={colors.textSub} style={{ marginTop: 40 }} />
          ) : solicitudes.length === 0 ? (
            <View style={{ alignItems: 'center', paddingTop: 40 }}>
              <Feather name="bell-off" size={40} color={colors.textSub} />
              <Text style={{ color: colors.textSub, fontSize: 14, marginTop: 15, textAlign: 'center' }}>Aún no tienes notificaciones para revisar aquí.</Text>
            </View>
          ) : (
            <>
              <Text style={{ color: colors.textSub, fontSize: 13, marginBottom: 15 }}>Tus avisos y recordatorios:</Text>
              {solicitudes.map((s) => (
                <TouchableOpacity key={s.clave} activeOpacity={0.8} onPress={() => navigation.navigate(s.destino ? s.destino.pantalla : 'Tablon', s.destino ? s.destino.params : {})} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 24, paddingVertical: 16, paddingHorizontal: 20, marginBottom: 12, opacity: !s.accion && !s.abierta && vistasPrevias.includes(s.clave) ? 0.5 : 1 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.textMain, fontWeight: '700', fontSize: 15 }}>{s.mensaje}</Text>
                    <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 2 }}>{s.detalle}</Text>
                    {s.fecha ? <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 5, opacity: 0.85 }}>{cuandoAviso(s.fecha)}</Text> : null}
                    {s.cenaTurno ? (
                      <AccionesCena
                        turno={s.cenaTurno}
                        isDark={isDark}
                        onHecho={(r) => {
                          if (r === 'confirmar') navigation.navigate('Cena');
                          else setSolicitudes((prev) => prev.filter((x) => x.clave !== s.clave));
                        }}
                      />
                    ) : null}
                  </View>
                  <Feather name="chevron-right" size={20} color={colors.textSub} />
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: TODOS LOS USUARIOS
// ==========================================
// Filtros de «Todos los usuarios»: quiénes pueden tener cada servicio (la Cena se divide en servir y presidir)
const FILTROS_ELEGIBLES = [
  { valor: 'ninos', frase: 'clases de niños', texto: 'Clases de niños', categoria: 'Clases de niños', ver: (m) => m.elegible_clases_ninos },
  { valor: 'predicaciones', frase: 'clases y predicaciones', texto: 'Clases y predicaciones', categoria: 'Predicaciones', ver: (m) => m.elegible_predicaciones },
  { valor: 'anexo', frase: 'el anexo', texto: 'Anexo', categoria: 'Anexo', ver: (m) => m.elegible_anexo },
  { valor: 'cena', frase: 'la Cena del Señor', texto: 'Cena del Señor', categoria: 'Cena', ver: (m) => m.elegible_mesa || m.elegible_presidir },
];
const FILTROS_CENA = [
  { valor: 'mesa', texto: 'Servir la cena', ver: (m) => m.elegible_mesa },
  { valor: 'presidir', texto: 'Presidir la cena', ver: (m) => m.elegible_presidir },
];
function TodosUsuariosScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const [maestros, setMaestros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState('todos');
  const [filtroCena, setFiltroCena] = useState(null);
  const tono = isDark ? 'oscuro' : 'claro';
  const columnas = useColumnas();
  const filtroActivo = FILTROS_ELEGIBLES.find((f) => f.valor === filtro);
  const cenaActiva = filtro === 'cena' ? FILTROS_CENA.find((f) => f.valor === filtroCena) : null;
  const lista = maestros.filter((m) => (cenaActiva ? cenaActiva.ver(m) : filtroActivo ? filtroActivo.ver(m) : true));
  const pastilla = (activa, texto, cuantos, categoria, onPress) => {
    const p = PALETA_MENU[tono][categoria];
    return (
      <TouchableOpacity key={texto} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: activa ? p.fondo : colors.cardBorder, backgroundColor: activa ? p.fondo : colors.cardBg }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: activa ? p.texto : colors.textMain }}>{texto}</Text>
        <Text style={{ fontSize: 12, fontWeight: '800', color: activa ? p.texto : colors.textSub }}>{cuantos}</Text>
      </TouchableOpacity>
    );
  };

  const listaRef = useRef(null);
  const [verArriba, setVerArriba] = useState(false);
  useFocusEffect(
    React.useCallback(() => {
      (async () => {
        const { data } = await supabase.from('maestros').select('*').order('nombre_usuario', { ascending: true });
        setMaestros(data || []);
        setCargando(false);
      })();
    }, []),
  );

  const descargarCSV = () => {
    const encabezados = ['Usuario', 'Nombre completo', 'PIN', 'Celular', 'Rol', 'Elegible Clases de niños', 'Elegible Predicaciones y Clases', 'Elegible Anexo', 'Elegible Servir la cena', 'Elegible Presidir la cena'];
    const si = (v) => (v ? 'Sí' : 'No');
    const filas = lista.map((m) => [m.nombre_usuario, m.nombre_completo || '', m.pin_acceso, m.telefono || '', m.rol, si(m.elegible_clases_ninos), si(m.elegible_predicaciones), si(m.elegible_anexo), si(m.elegible_mesa), si(m.elegible_presidir)]);
    const nombreFiltro = cenaActiva || filtroActivo ? '_' + sinAcentos((cenaActiva || filtroActivo).texto).replace(/\s+/g, '-') : '';
    descargarTablaCSV(`usuarios_indus${nombreFiltro}_${fechaISO(new Date())}.csv`, encabezados, filas);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView ref={listaRef} onScroll={(e) => setVerArriba(e.nativeEvent.contentOffset.y > 700)} scrollEventThrottle={100} contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Todos los usuarios</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>{filtro === 'todos' ? `${maestros.length} en total` : `${lista.length} de ${maestros.length}`}</Text>
          </View>
          <TouchableOpacity onPress={descargarCSV} style={{ padding: 8 }}>
            <Feather name="download" size={20} color={colors.textSub} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        <View style={{ width: '95%', maxWidth: 850 }}>
          {!cargando && (
            <>
              {/* En celular las pastillas se recorren de lado; en tablet y PC se acomodan en renglones */}
              {React.createElement(
                columnas >= 2 ? View : ScrollView,
                columnas >= 2 ? { style: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } } : { horizontal: true, showsHorizontalScrollIndicator: false, style: { flexGrow: 0 }, contentContainerStyle: { gap: 8, paddingBottom: 4 } },
                pastilla(filtro === 'todos', 'Todos', maestros.length, 'Usuarios', () => setFiltro('todos')),
                ...FILTROS_ELEGIBLES.map((f) =>
                  pastilla(filtro === f.valor, f.texto, maestros.filter(f.ver).length, f.categoria, () => {
                    setFiltro(f.valor);
                    setFiltroCena(null);
                  }),
                ),
              )}
              {filtro === 'cena' ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: PALETA_MENU[tono]['Cena'].fondo }}>
                  {FILTROS_CENA.map((f) => pastilla(filtroCena === f.valor, f.texto, maestros.filter(f.ver).length, 'Cena', () => setFiltroCena(filtroCena === f.valor ? null : f.valor)))}
                </View>
              ) : null}
              <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 12, marginBottom: 4 }}>
                {filtro === 'todos' ? 'Toca una categoría para ver quién es elegible.' : lista.length === 0 ? 'Nadie está marcado todavía. Para marcar a alguien, abre su ficha y toca «Editar».' : `${lista.length === 1 ? '1 hermano' : `${lista.length} hermanos`} ${cenaActiva ? (lista.length === 1 ? 'puede ' : 'pueden ') + cenaActiva.texto.toLowerCase() : (lista.length === 1 ? 'elegible para ' : 'elegibles para ') + filtroActivo.frase}`}
              </Text>
            </>
          )}
          {cargando && <ActivityIndicator style={{ marginTop: 20 }} color={colors.textSub} />}
          {!cargando &&
            lista.map((maestro) => (
              <TouchableOpacity key={maestro.id} style={[styles.userRow, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => navigation.navigate('DetalleUsuario', { maestro })}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userTextName, { color: colors.textMain }]}>{ponerMayusculas(maestro.nombre_completo || maestro.nombre_usuario)}</Text>
                </View>
                <Feather name="chevron-right" size={20} color={colors.textSub} />
              </TouchableOpacity>
            ))}
        </View>
      </ScrollView>
      {verArriba ? (
        <TouchableOpacity onPress={() => listaRef.current && listaRef.current.scrollTo({ y: 0, animated: true })} accessibilityLabel="Volver arriba" style={{ position: 'absolute', right: 20, bottom: 28, width: 52, height: 52, borderRadius: 26, backgroundColor: PALETA_MENU[isDark ? 'oscuro' : 'claro']['Usuarios'].fondo, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
          <Feather name="arrow-up" size={22} color={PALETA_MENU[isDark ? 'oscuro' : 'claro']['Usuarios'].texto} />
        </TouchableOpacity>
      ) : null}
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: DETALLE DE USUARIO
// ==========================================
function DetalleUsuarioScreen({ route, navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const { width: anchoPantalla } = useWindowDimensions();
  const [maestro, setMaestro] = useState(route.params.maestro);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const cerrarAlerta = () => setAlerta({ ...alerta, visible: false });

  const compartirWhatsApp = () => {
    const numeroLimpio = (maestro.telefono || '').replace(/\D/g, '');
    if (!numeroLimpio) {
      return setAlerta({ visible: true, titulo: 'Sin número', mensaje: 'Esta persona no tiene un número celular guardado.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: '#EFBC68' });
    }
    const mensaje = `¡Hola! Aquí tienes tus accesos.\n\n👤 Usuario: ${maestro.nombre_usuario}\n🔑 PIN: ${maestro.pin_acceso}`;
    Linking.openURL(`https://wa.me/52${numeroLimpio}?text=${encodeURIComponent(mensaje)}`);
  };

  const copiarInfo = async () => {
    await Clipboard.setStringAsync(`Usuario: ${maestro.nombre_usuario}\nPIN: ${maestro.pin_acceso}`);
    mostrarMensaje('Se copió al portapapeles');
  };

  // Dar de baja desde aquí, igual que en el panel (nadie puede darse de baja a sí mismo)
  const confirmarBaja = () => {
    if (maestro.nombre_usuario === usuarioActivoGlobal) return setAlerta({ visible: true, titulo: 'Acción denegada', mensaje: 'No puedes dar de baja tu propia cuenta.', onConfirmar: cerrarAlerta, isDark: isDark });
    setAlerta({
      visible: true,
      titulo: 'Dar de baja',
      mensaje: `¿Seguro que quieres dar de baja a ${ponerMayusculas(maestro.nombre_completo || maestro.nombre_usuario)}? Ya no podrá entrar a la app.`,
      textoConfirmar: 'Dar de baja',
      onCancelar: cerrarAlerta,
      isDark: isDark,
      themeColor: '#C97A7A',
      onConfirmar: async () => {
        cerrarAlerta();
        const { data: resultado, error } = await supabase.functions.invoke('eliminar-maestro', { body: { maestro_id: maestro.id } });
        if (error || resultado?.error) return setTimeout(() => setAlerta({ visible: true, titulo: 'Error', mensaje: resultado?.error || error?.message || 'No se pudo dar de baja.', onConfirmar: cerrarAlerta, isDark: isDark }), 300);
        if (navigation.canGoBack()) navigation.goBack();
        else navigation.navigate('Admin');
      },
    });
  };

  const recargar = async () => {
    const { data } = await supabase.from('maestros').select('*').eq('id', maestro.id).single();
    if (data) setMaestro(data);
  };

  const guardarEdicion = async (datos) => {
    setMostrarModal(false);
    await supabase
      .from('maestros')
      .update({
        telefono: datos.telefono,
        nombre_completo: datos.nombre_completo,
        elegible_clases_ninos: datos.elegible_clases_ninos,
        elegible_predicaciones: datos.elegible_predicaciones,
        rol: datos.rol,
        equipo: datos.equipo,
                elegible_presidir: datos.elegible_presidir,
        elegible_mesa: datos.elegible_mesa,
        elegible_anexo: datos.elegible_anexo,
        encargado: datos.encargado,
      })
      .eq('id', maestro.id);
    recargar();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20, alignItems: 'center' }}>
        <View style={[styles.headerRowSpaceBetween, { width: '95%', maxWidth: 850, alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>{ponerMayusculas(maestro.nombre_completo || maestro.nombre_usuario)}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

                <View style={{ width: '95%', maxWidth: 850 }}>
          {(() => {
            const pal = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
            const dos = anchoPantalla >= 700;
            const tarjeta = { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, paddingVertical: 16, paddingHorizontal: 18, marginBottom: 12 };
            const titulo = (t) => <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.4, color: colors.textSub, marginBottom: 10 }}>{t}</Text>;
            const fila = (icono, etiqueta, valor, ultima) => (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: ultima ? 0 : 1, borderBottomColor: colors.cardBorder }}>
                <Feather name={icono} size={16} color={colors.textSub} />
                <Text style={{ flex: 1, marginLeft: 12, fontSize: 14, color: colors.textSub }}>{etiqueta}</Text>
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textMain }}>{valor}</Text>
              </View>
            );
            // Píldora del color del área: rellena si aplica, solo contorno y tachada si no
            const pastilla = (texto, categoria, activa) => (
              <View key={texto} style={{ paddingVertical: 7, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1.5, borderColor: activa ? pal[categoria].fondo : colors.cardBorder, backgroundColor: activa ? pal[categoria].fondo : 'transparent' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: activa ? pal[categoria].texto : colors.textSub, opacity: activa ? 1 : 0.7, textDecorationLine: activa ? 'none' : 'line-through' }}>{texto}</Text>
              </View>
            );
            const encargos = AREAS_ENCARGADO.filter((a) => (maestro.encargado || []).includes(a.clave));
            const datos = (
              <View style={tarjeta}>
                {titulo('Datos')}
                {fila('phone', 'Celular', maestro.telefono || 'Sin definir')}
                {fila('user', 'Usuario de acceso', maestro.nombre_usuario)}
                {fila('lock', 'PIN', maestro.pin_acceso, true)}
              </View>
            );
            const acceso = (
              <View style={tarjeta}>
                {titulo('Acceso')}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {maestro.rol === 'administrador' ? pastilla('Administrador general', 'Anuncios', true) : encargos.length > 0 ? encargos.map((a) => pastilla(a.cargo, a.categoria, true)) : <Text style={{ fontSize: 14, color: colors.textSub }}>Sin cargos</Text>}
                </View>
              </View>
            );
            const elegible = (
              <View style={tarjeta}>
                {titulo('Elegible para')}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {pastilla('Clases de niños', 'Clases de niños', maestro.elegible_clases_ninos)}
                  {pastilla('Predicaciones y Clases', 'Predicaciones', maestro.elegible_predicaciones)}
                  {pastilla('Clases en el anexo', 'Anexo', maestro.elegible_anexo)}
                  {pastilla('Presidir la Cena', 'Cena', maestro.elegible_presidir)}
                  {pastilla('Servir la mesa', 'Cena', maestro.elegible_mesa)}
                </View>
              </View>
            );
            // Celular: centrados. Tablet y PC: debajo de «Datos», en dos filas parejas
            const boton = (b) => (dos ? <View key={b.props.texto} style={{ flexBasis: '45%', flexGrow: 1 }}>{b}</View> : b);
            const botones = (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: dos ? 'flex-start' : 'center', marginTop: dos ? 2 : 10 }}>
                {boton(<BotonChico key="editar" icono="edit-2" texto="Editar" categoria="Usuarios" lleno={dos} isDark={isDark} onPress={() => setMostrarModal(true)} />)}
                {boton(<BotonChico key="compartir" icono="share-2" texto="Compartir" neutro lleno={dos} isDark={isDark} onPress={compartirWhatsApp} />)}
                {boton(<BotonChico key="copiar" icono="copy" texto="Copiar" neutro lleno={dos} isDark={isDark} onPress={copiarInfo} />)}
                {boton(<BotonChico key="baja" icono="trash-2" texto="Dar de baja" peligro lleno={dos} isDark={isDark} onPress={confirmarBaja} />)}
              </View>
            );
            return dos ? (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  {datos}
                  {botones}
                </View>
                <View style={{ flex: 1 }}>
                  {acceso}
                  {elegible}
                </View>
              </View>
            ) : (
              <>
                {datos}
                {acceso}
                {elegible}
                {botones}
              </>
            );
          })()}
        </View>
      </ScrollView>
      <ModalEdicion visible={mostrarModal} maestro={maestro} onCancelar={() => setMostrarModal(false)} onGuardar={guardarEdicion} isDark={isDark} />
      <AlertaPersonalizada {...alerta} />
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA 2: TEMAS MENSUALES
// ==========================================
function TemasScreen({ route, navigation }) {
  const { grupo } = route.params;
  const { isDark } = useContext(ThemeContext);
  const [meses, setMeses] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [verFuturo] = useState(!!route?.params?.verFuturo);
  const columnas = useColumnas();
  const theme = getThemeColors(grupo, isDark);
  const colors = getColors(isDark);

  // Meses del temario: los que tienen clases asignadas en este grupo (a ti, si eres maestro), desde el mes actual.
  // Si el mes aún no tiene contenido, igual aparece, con sus domingos en blanco.
  useEffect(() => {
    (async () => {
      const hoy = new Date();
      const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
            const esAdmin = puedeArea('ninos');
      let consulta = supabase.from('clases_asignadas').select('mes_anio, nombre_usuario, coordinador').eq('grupo', grupo).range(0, 4999);
      if (!esAdmin) consulta = consulta.or(`nombre_usuario.ilike.${usuarioActivoGlobal},coordinador.ilike.${usuarioActivoGlobal}`);
      const [{ data: asignadas }, { data: temas }, { data: conContenido }] = await Promise.all([consulta, supabase.from('temas_mensuales').select('*'), supabase.from('clases_detalle').select('tema_id').eq('rango_edad', grupo).range(0, 4999)]);
      // Cada quien ve todos los meses donde tiene clases (como maestro o coordinador).
      // El administrador ve todos los meses programados, desde el mes en curso.
      const yo = (usuarioActivoGlobal || '').toLowerCase();
      const esMia = (r) => (r.nombre_usuario || '').toLowerCase() === yo || (r.coordinador || '').toLowerCase() === yo;
      const lista = (asignadas || []).filter((r) => parsearMesAnio(r.mes_anio) && parsearMesAnio(r.mes_anio) >= inicioMes && (esAdmin || parsearMesAnio(r.mes_anio) <= new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1)));
      const etiquetas = new Set((esAdmin ? lista : lista.filter(esMia)).map((r) => r.mes_anio));
      const idsConContenido = new Set((conContenido || []).map((c) => c.tema_id));
      const porMes = {};
      etiquetas.forEach((etq) => {
        const fecha = parsearMesAnio(etq);
        if (!fecha || fecha < inicioMes) return;
        const mesAnio = `${NOMBRES_MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
        const tema = (temas || []).find((t) => (t.mes_anio || '').toLowerCase() === mesAnio.toLowerCase());
        porMes[mesAnio] = { mesAnio, fecha, tema: tema || { id: null, titulo_tema: mesAnio, mes_anio: mesAnio }, conContenido: !!(tema && idsConContenido.has(tema.id)) };
      });
      setMeses(Object.values(porMes).sort((a, b) => a.fecha - b.fecha));
      setCargando(false);
    })();
  }, [grupo, verFuturo]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, flex: 1, paddingBottom: 20 }}>
          <View style={styles.headerRowSpaceBetween}>
            <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }}>
              <Feather name="arrow-left" size={22} color={colors.textSub} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.titleMini, { color: colors.textMain }]}>TEMARIO</Text>
              <Text style={[styles.subtitle, { color: theme.textDark }]}>Grupo: {grupo}</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')} style={{ marginLeft: 10 }}>
              <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 40, height: 29, resizeMode: 'contain' }} />
            </TouchableOpacity>
          </View>

          {cargando ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.main} />
            </View>
          ) : (
            <View style={[styles.listContainer, columnas >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }]}>
              {meses.length === 0 ? (
                <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, width: '100%' }]}>
                  <Feather name="calendar" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
                  <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Sin meses próximos</Text>
                  <Text style={[styles.emptyText, { color: colors.textSub }]}>Cuando se asignen clases de este grupo, aparecerán aquí.</Text>
                </View>
              ) : (
                meses.map((m) => <TarjetaLista key={m.mesAnio} icono="calendar" titulo={m.mesAnio} subtitulo={m.conContenido ? (m.tema.titulo_tema && m.tema.titulo_tema !== m.mesAnio ? m.tema.titulo_tema : 'Contenido listo') : 'Contenido pendiente'} categoria={grupo} isDark={isDark} ancho={columnas >= 2 ? '48.5%' : '100%'} onPress={() => navigation.navigate('Clases', { tema: m.tema, grupo: grupo })} />)
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA 3: INDICE DE CLASES DEL MES
// ==========================================
function ClasesScreen({ route, navigation }) {
  const { tema, grupo } = route.params;
  const { isDark } = useContext(ThemeContext);
  const [clasesReales, setClasesReales] = useState([]);
  const [fechasPermitidas, setFechasPermitidas] = useState(null);
  const fechaDeClase = (c) => {
    const mes = parsearMesAnio(tema.mes_anio);
    return mes ? domingosDelMes(mes.getFullYear(), mes.getMonth())[c.numero_clase - 1] || null : null;
  };
  // Los maestros solo ven sus clases que aún no pasan; coordinadores y administradores ven todas
  const hoyClases = fechaISO(new Date());
  const yaPaso = (c) => {
    const f = fechaDeClase(c);
    return !!f && f < hoyClases;
  };
  const domingosMes = (() => {
    const m = parsearMesAnio(tema.mes_anio);
    return m ? domingosDelMes(m.getFullYear(), m.getMonth()) : [];
  })();
  // Cada domingo con su clase; si todavía no se sube el contenido, aparece como «Contenido pendiente»
  const clasesDelMes = domingosMes.map((f, i) => clasesReales.find((c) => c.numero_clase === i + 1) || { id: `pendiente-${i + 1}`, numero_clase: i + 1, titulo_clase: `Clase ${i + 1}`, pendiente: true });
  const clasesVisibles = fechasPermitidas ? clasesDelMes.filter((c) => fechasPermitidas.includes(fechaDeClase(c)) && !yaPaso(c)) : clasesDelMes;
  const [filasMes, setFilasMes] = useState([]);
  const [pendientesIds, setPendientesIds] = useState([]);
  const enfocada = useIsFocused();
  const apoyoPendiente = (c) => {
    const fecha = fechaDeClase(c);
    return filasMes.some((r) => r.fecha === fecha && pendientesIds.includes(r.id));
  };
  const [mapaNombres, setMapaNombres] = useState({});
  useEffect(() => {
    cargarMapaNombres().then(setMapaNombres);
  }, []);
  useEffect(() => {
    (async () => {
      const mes = parsearMesAnio(tema.mes_anio);
      if (!mes) return;
      const etiqueta = `${NOMBRES_MESES[mes.getMonth()]} ${mes.getFullYear()}`;
      const { data } = await supabase.from('clases_asignadas').select('id, fecha, nombre_usuario, usuario_original').eq('grupo', grupo).eq('mes_anio', etiqueta);
      setFilasMes(data || []);
      const ids = (data || []).map((r) => r.id);
      if (ids.length > 0) {
        const { data: pend } = await supabase.from('solicitudes_sustitucion').select('clase_asignada_id').in('clase_asignada_id', ids).eq('estado', 'Pendiente');
        setPendientesIds((pend || []).map((p) => p.clase_asignada_id));
      } else {
        setPendientesIds([]);
      }
    })();
  }, [tema.id, grupo, enfocada]);
  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u);
    const verTodos = puedeArea('ninos') || fechasPermitidas === null;
  // Texto de cada domingo: quién tiene la clase y, si alguien la cubre, quién la cubre y a quién
  const textoAsignado = (c) => {
    const fecha = fechaDeClase(c);
    const filas = filasMes.filter((r) => r.fecha === fecha);
    const cubiertas = filas.filter((r) => r.usuario_original && r.usuario_original.toLowerCase() !== (r.nombre_usuario || '').toLowerCase());
    const titulares = filas.filter((r) => !cubiertas.includes(r));
    const lineas = [];
    if (verTodos && titulares.length > 0) lineas.push(`Asignado a: ${[...new Set(titulares.map((r) => nombreDe(r.nombre_usuario)))].join(', ')}`);
    cubiertas.forEach((r) => lineas.push(`Cubre: ${nombreDe(r.nombre_usuario)} (en lugar de ${nombreDe(r.usuario_original)})`));
    return lineas.length > 0 ? lineas.join('\n') : null;
  };
  const columnas = useColumnas();
  const [cargando, setCargando] = useState(true);
  const theme = getThemeColors(grupo, isDark);
  const colors = getColors(isDark);

  useEffect(() => {
    async function obtenerClases() {
      const { data, error } = tema.id ? await supabase.from('clases_detalle').select('*').eq('tema_id', tema.id).eq('rango_edad', grupo).order('numero_clase', { ascending: true }) : { data: [], error: null };
      if (!error && data) {
        let permitidas = null;
        const mesTema = parsearMesAnio(tema.mes_anio);
                if (!puedeArea('ninos') && mesTema) {
          const etiquetaMes = `${NOMBRES_MESES[mesTema.getMonth()]} ${mesTema.getFullYear()}`;
          const { data: filas } = await supabase.from('clases_asignadas').select('fecha, nombre_usuario, coordinador').eq('grupo', grupo).eq('mes_anio', etiquetaMes).or(`nombre_usuario.ilike.${usuarioActivoGlobal},coordinador.ilike.${usuarioActivoGlobal}`);
          const yo = (usuarioActivoGlobal || '').toLowerCase();
          const lista = filas || [];
          if (!lista.some((r) => (r.coordinador || '').toLowerCase() === yo)) {
            permitidas = lista.filter((r) => (r.nombre_usuario || '').toLowerCase() === yo).map((r) => r.fecha);
          }
        }
        setFechasPermitidas(permitidas);
        setClasesReales(data);
      }
      setCargando(false);
    }
    obtenerClases();
  }, [tema.id, grupo]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5, justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={[styles.headerSoloText, { flex: 1 }]}>
            <Text style={[styles.titleMini, { color: colors.textMain }]}>{tema.titulo_tema.toUpperCase()}</Text>
            <Text style={[styles.subtitle, { color: theme.textDark }]}>
              {tema.mes_anio} • {grupo}
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        {cargando ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.main} />
          </View>
        ) : (
          <ScrollView style={styles.listContainer}>
            {clasesVisibles.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                <Feather name="book" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
                <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Sin lecciones</Text>
                <Text style={[styles.emptyText, { color: colors.textSub }]}>Las clases para este mes aún no han sido cargadas.</Text>
              </View>
            ) : (
              <View style={columnas >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {clasesVisibles.map((clase) => (
                  <TarjetaLista key={clase.id} numero={clase.numero_clase} titulo={clase.pendiente ? 'Contenido pendiente' : clase.titulo_clase} detalle={!clase.pendiente && clase.texto_base ? `Base: ${clase.texto_base}` : null} asignado={textoAsignado(clase)} etiqueta={yaPaso(clase) ? 'Ya pasó' : apoyoPendiente(clase) ? 'Apoyo pendiente' : null} categoria={grupo} isDark={isDark} ancho={columnas >= 2 ? '48.5%' : '100%'} onPress={() => navigation.navigate('ClaseDetalle', { clase, tema, grupo })} />
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA 4: LECTURA DE CLASE COMPLETA
// ==========================================
function ClaseDetalleScreen({ route, navigation }) {
  const { clase, tema, grupo } = route.params;
  const { isDark } = useContext(ThemeContext);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const theme = getThemeColors(grupo, isDark);
  const colors = getColors(isDark);

  function cerrarAlerta() {
    setAlerta({ ...alerta, visible: false });
  }

  const [mostrarLista, setMostrarLista] = useState(false);
  const [asignacion, setAsignacion] = useState(null);
  const [mostrarApoyo, setMostrarApoyo] = useState(false);
  const [maestrosElegibles, setMaestrosElegibles] = useState([]);
  const paletaGrupo = PALETA_MENU[isDark ? 'oscuro' : 'claro'][grupo] || PALETA_MENU[isDark ? 'oscuro' : 'claro']['Niños'];
  // La fecha de la clase es el domingo número N del mes del tema
  const fechaClase = (() => {
    const mes = parsearMesAnio(tema.mes_anio);
    if (!mes) return null;
    return domingosDelMes(mes.getFullYear(), mes.getMonth())[clase.numero_clase - 1] || null;
  })();

  const cargarAsignacion = async () => {
    if (!fechaClase) return;
    const { data } = await supabase.from('clases_asignadas').select('*').eq('fecha', fechaClase).eq('grupo', grupo).limit(1);
    setAsignacion(data && data.length > 0 ? data[0] : null);
  };

  useEffect(() => {
    cargarAsignacion();
    (async () => {
      const { data } = await supabase.rpc('nombres_publicos');
      setMaestrosElegibles((data || []).filter((m) => m.elegible_clases_ninos));
    })();
  }, []);

  function abrirApoyo() {
    const aviso = (mensaje) => setAlerta({ visible: true, titulo: 'Aviso', mensaje, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main });
    if (!fechaClase) return aviso('No se pudo determinar la fecha de esta clase.');
    if (!asignacion) return aviso('Esta clase todavía no tiene a nadie asignado, así que no se puede pedir apoyo.');
    if (rolUsuarioActivoGlobal !== 'administrador' && asignacion.nombre_usuario.toLowerCase() !== usuarioActivoGlobal.toLowerCase()) return aviso('Solo la persona asignada a esta clase puede pedir apoyo.');
    setMostrarApoyo(true);
  }

  const enviarSolicitudClase = async (opciones = {}) => {
    const { destino = null, tipo = null, fechaIntercambioId = null } = opciones;
    setMostrarApoyo(false);
    const mostrar = (titulo, mensaje) => setTimeout(() => setAlerta({ visible: true, titulo, mensaje, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
    const { data: existente } = await supabase.from('solicitudes_sustitucion').select('id').eq('clase_asignada_id', asignacion.id).eq('estado', 'Pendiente');
    if (existente && existente.length > 0) return mostrar('Ya existe', 'Ya hay una solicitud de apoyo pendiente para esta clase.');
    const fechaBonita = new Date(fechaClase + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    const { error } = await supabase.from('solicitudes_sustitucion').insert([
      {
        mes_anio: asignacion.mes_anio,
        titulo_tema: fechaBonita,
        grupo_clase: grupo,
        maestro_solicitante: asignacion.nombre_usuario,
        clase_asignada_id: asignacion.id,
        fecha_referencia: fechaClase,
        maestro_destino: destino,
        tipo_intercambio: tipo,
        clase_asignada_id_intercambio: fechaIntercambioId,
      },
    ]);
    if (error) mostrar('Error', error.message);
    else mostrar('Enviado', destino ? 'Tu solicitud se envió directamente a esa persona.' : 'Tu solicitud ya aparece en las Solicitudes de Apoyo.');
  };

  function abrirLista() {
    if (!fechaClase) return setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'No se pudo determinar la fecha de esta clase.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main });
    setMostrarLista(true);
  }

  // Vista previa de los PDF (actividad e ilustraciones) dentro de la app; desde ahí se pueden descargar
  const [verPdf, setVerPdf] = useState(null);
  function descargarPDF() {
    if (!clase.url_pdf) return setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'Esta clase aún no tiene un PDF asignado.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main });
    setVerPdf({ url: clase.url_pdf, titulo: 'Actividad' });
  }

  // La clase completa como PDF (se arma al momento, no ocupa espacio)
  const [preparandoPdf, setPreparandoPdf] = useState(false);
  const descargarClase = async () => {
    const t = fechaClase ? new Date(fechaClase + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) : `Clase ${clase.numero_clase}`;
    const datos = { clase, grupo, subtitulo: `${t.charAt(0).toUpperCase() + t.slice(1)} • ${grupo}` };
    // En Android y en la computadora se abre «Imprimir»; en iPhone se arma el PDF y se comparte
    if (!esIPhone()) return imprimirClase(datos);
    if (preparandoPdf) return;
    setPreparandoPdf(true);
    try {
      const archivo = await crearPdfClase(datos);
      setAlerta({
        visible: true,
        titulo: 'Tu PDF está listo',
        mensaje: 'Toca «Guardar» y elige «Guardar en Archivos», imprimir o mandarlo por WhatsApp.',
        textoConfirmar: 'Guardar',
        onCancelar: cerrarAlerta,
        isDark: isDark,
        themeColor: theme.main,
        onConfirmar: () => {
          cerrarAlerta();
          compartirArchivo(archivo);
        },
      });
    } catch (e) {
      setAlerta({ visible: true, titulo: 'No se pudo', mensaje: 'No se pudo preparar el PDF. Revisa tu conexión e intenta de nuevo.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main });
    }
    setPreparandoPdf(false);
  };

  const [fotoAbierta, setFotoAbierta] = useState(null);
  const columnasFotos = useColumnas();
  const SeccionDeClase = ({ seccion }) => (
    <View style={styles.seccionDetalle}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
        <Text style={[styles.seccionTitulo, { color: theme.textDark, marginBottom: 0 }]}>{seccion.titulo}</Text>
        {seccion.tiempo ? (
          <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: paletaGrupo.fondo }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: paletaGrupo.texto }}>{seccion.tiempo}</Text>
          </View>
        ) : null}
      </View>
      {seccion.texto ? <TextoConTablas texto={seccion.texto} tablas={seccion.tablas} paleta={paletaGrupo} isDark={isDark} estiloTexto={[styles.seccionTexto, { color: colors.textMain }]} /> : null}
      {Array.isArray(seccion.imagenes) && seccion.imagenes.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 10, marginTop: 12 }}>
          {seccion.imagenes.map((f, i) => (
            <TouchableOpacity key={i} activeOpacity={0.85} onPress={() => setFotoAbierta(f)} accessibilityLabel="Ver foto" style={{ width: columnasFotos === 3 ? '23%' : columnasFotos === 2 ? '31%' : '47%', borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.cardBorder }}>
              <Image source={{ uri: f.url }} style={{ width: '100%', aspectRatio: f.ancho && f.alto ? f.ancho / f.alto : 1 }} resizeMode="contain" />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );

  const RenderSeccion = ({ titulo, texto }) => {
    if (!texto) return null;
    return (
      <View style={styles.seccionDetalle}>
        <Text style={[styles.seccionTitulo, { color: theme.textDark }]}>{titulo}</Text>
        <Text style={[styles.seccionTexto, { color: colors.textMain }]}>{texto}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 5, paddingBottom: 30, width: '95%', maxWidth: 850, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.detalleTitleMain, { color: colors.textMain }]}>{clase.titulo_clase}</Text>
        <Text style={[styles.detalleSubtitle, { color: theme.main }]}>
          {fechaClase
            ? (() => {
                const t = new Date(fechaClase + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
                return t.charAt(0).toUpperCase() + t.slice(1);
              })()
            : `Clase ${clase.numero_clase}`}{' '}
          • {grupo}
        </Text>
        {clase.texto_base ? <Text style={[styles.detalleBase, { color: colors.textSub }]}>Base bíblica: {clase.texto_base}</Text> : null}
        <TouchableOpacity onPress={abrirLista} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 999, backgroundColor: paletaGrupo.fondo }}>
          <Feather name="check-circle" size={18} color={paletaGrupo.texto} />
          <Text style={{ color: paletaGrupo.texto, fontWeight: '700', fontSize: 14 }}>Tomar lista</Text>
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

        {clase.pendiente ? (
          <View style={{ backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, padding: 20, marginBottom: 14 }}>
            <Feather name="clock" size={22} color={theme.textDark} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textMain, marginTop: 8 }}>Contenido pendiente</Text>
            <Text style={{ fontSize: 14, color: colors.textSub, marginTop: 4, lineHeight: 20 }}>El contenido de esta clase todavía no se ha subido. Aun así puedes tomar lista o pedir apoyo.</Text>
          </View>
        ) : null}
        {Array.isArray(clase.secciones) && clase.secciones.length > 0 ? (
          clase.secciones.map((s, i) => <SeccionDeClase key={i} seccion={s} />)
        ) : (
          <>
            <RenderSeccion titulo="Objetivo del Maestro" texto={clase.objetivo} />
            <RenderSeccion titulo="Puntos Clave" texto={clase.puntos_clave} />
            <RenderSeccion titulo="Bienvenida y Rompehielos (15 min)" texto={clase.rompehielos} />
            <RenderSeccion titulo="Introducción (10 min)" texto={clase.introduccion} />
            <RenderSeccion titulo="Historia Bíblica (25 min)" texto={clase.historia} />
            <RenderSeccion titulo="Puntos a Resaltar (15 min)" texto={clase.puntos_resaltar} />
            <RenderSeccion titulo="Versículo a Memorizar (15 min)" texto={clase.versiculo_memoria} />
            <RenderSeccion titulo="Actividad Sugerida (25 min)" texto={clase.actividad_sugerida} />
          </>
        )}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
          <BotonChico icono="life-buoy" texto="Solicitar apoyo" categoria={grupo} isDark={isDark} onPress={abrirApoyo} />
          {clase.url_pdf ? <BotonChico icono="download" texto="Actividad" categoria={grupo} isDark={isDark} onPress={descargarPDF} /> : null}
          {clase.url_ilustraciones ? <BotonChico icono="image" texto="Ilustraciones" categoria={grupo} isDark={isDark} onPress={() => setVerPdf({ url: clase.url_ilustraciones, titulo: 'Ilustraciones' })} /> : null}
          {Platform.OS === 'web' && !clase.pendiente && Array.isArray(clase.secciones) && clase.secciones.length > 0 ? <BotonChico icono="printer" texto={preparandoPdf ? 'Preparando…' : 'Clase en PDF'} categoria={grupo} isDark={isDark} onPress={descargarClase} /> : null}
        </View>
      </ScrollView>
      <AlertaPersonalizada {...alerta} />
      <ModalSolicitarApoyo visible={mostrarApoyo} tipoItem="clase" item={asignacion} maestrosElegibles={maestrosElegibles} usuarioPropio={usuarioActivoGlobal} isDark={isDark} onCancelar={() => setMostrarApoyo(false)} onConfirmar={enviarSolicitudClase} />
      <VisorPDF url={verPdf && verPdf.url} titulo={verPdf ? verPdf.titulo : ''} onCerrar={() => setVerPdf(null)} isDark={isDark} categoria={grupo} />
      <ModalAsistencia visible={mostrarLista} onCerrar={() => setMostrarLista(false)} fecha={fechaClase} grupo={grupo} isDark={isDark} usuario={usuarioActivoGlobal} />
      <Modal visible={!!fotoAbierta} transparent animationType="fade" onRequestClose={() => setFotoAbierta(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setFotoAbierta(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          {fotoAbierta ? <Image source={{ uri: fotoAbierta.url }} style={{ width: '100%', height: '85%' }} resizeMode="contain" /> : null}
          <View style={{ position: 'absolute', top: 36, right: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="x" size={24} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: DOMINGOS DE UN GRUPO SIN TEMARIO PROPIO (cuneros y grupos de la tarde)
// ==========================================
function DomingosScreen({ route, navigation }) {
  const grupo = route?.params?.grupo;
  const mes = route?.params?.mes;
  // Si se entró desde la tarjeta de un mes, solo se muestran los domingos de ese mes
  const mesFiltro = (() => {
    const m = parsearMesAnio(mes);
    return m ? fechaISO(m).slice(0, 7) : null;
  })();
  const info = GRUPOS_INFO[grupo] || {};
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const theme = getThemeColors(grupo, isDark);
    const columnas = useColumnas();
  const esAdmin = puedeArea('ninos');
  const yo = (usuarioActivoGlobal || '').toLowerCase();
  const hoy = fechaISO(new Date());
  const [filas, setFilas] = useState([]);
  const [verTodo, setVerTodo] = useState(false);
  const [repasos, setRepasos] = useState({});
  const [cargando, setCargando] = useState(true);
  const [mapaNombres, setMapaNombres] = useState({});
  useEffect(() => {
    cargarMapaNombres().then(setMapaNombres);
  }, []);
  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u);

  useFocusEffect(
    React.useCallback(() => {
      (async () => {
        const d = new Date();
        const inicio = fechaISO(new Date(d.getFullYear(), d.getMonth(), 1));
        const { data } = await supabase.from('clases_asignadas').select('id, fecha, nombre_usuario, usuario_original, coordinador').eq('grupo', grupo).gte('fecha', inicio).order('fecha', { ascending: true }).range(0, 999);
        const todas = data || [];
        const mesDe = (r) => r.fecha.slice(0, 7);
        // Meses que coordino: ahí veo todos los domingos del grupo
        const mesesCoordino = new Set(todas.filter((r) => (r.coordinador || '').toLowerCase() === yo).map(mesDe));
        setVerTodo(esAdmin || mesesCoordino.size > 0);
        // Los maestros ven todos sus domingos que aún no pasan, de todos los meses; el administrador ve todos los programados
        const visibles = todas.filter((r) => esAdmin || (r.fecha <= finDeVentana() && (((r.nombre_usuario || '').toLowerCase() === yo && r.fecha >= hoy) || mesesCoordino.has(mesDe(r))))).filter((r) => !mesFiltro || mesDe(r) === mesFiltro);
        setFilas(visibles);
        setCargando(false);
        if (info.repasoDe) {
          const fechas = [...new Set(visibles.map((r) => r.fecha))].slice(0, 12);
          const mapa = {};
          for (const f of fechas) mapa[f] = await clasesDeRepaso(info.repasoDe, f);
          setRepasos(mapa);
        }
      })();
    }, [grupo, mesFiltro]),
  );

  const fechas = [...new Set(filas.map((r) => r.fecha))];
  const fechaBonita = (f) => {
    const t = new Date(f + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const textoAsignado = (f) => {
    const delDia = filas.filter((r) => r.fecha === f);
    const lineas = [];
    const titulares = delDia.filter((r) => !r.usuario_original || r.usuario_original.toLowerCase() === (r.nombre_usuario || '').toLowerCase());
    if (verTodo && titulares.length > 0) lineas.push(`Asignado a: ${[...new Set(titulares.map((r) => nombreDe(r.nombre_usuario)))].join(', ')}`);
    delDia.filter((r) => !titulares.includes(r)).forEach((r) => lineas.push(`Cubre: ${nombreDe(r.nombre_usuario)} (en lugar de ${nombreDe(r.usuario_original)})`));
    return lineas.length > 0 ? lineas.join('\n') : null;
  };
  const textoRepaso = (f) => {
    const r = repasos[f];
    if (!r) return null;
    const titulos = [r.anterior, r.actual].filter(Boolean).map((x) => `«${x.clase.titulo_clase}»`);
    return titulos.length > 0 ? `Repaso: ${titulos.join(' y ')}` : 'Las clases de la mañana aún no están cargadas';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5, justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={[styles.headerSoloText, { flex: 1 }]}>
            <Text style={[styles.titleMini, { color: colors.textMain }]}>{(grupo || '').toUpperCase()}</Text>
            <Text style={[styles.subtitle, { color: theme.textDark }]}>
              {mes ? `${mes} • ` : ''}
              {info.turno} • {info.edades}
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        {cargando ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.main} />
          </View>
        ) : (
          <ScrollView style={styles.listContainer}>
            {fechas.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                <Feather name={info.icono || 'calendar'} size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
                <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Sin domingos asignados</Text>
                <Text style={[styles.emptyText, { color: colors.textSub }]}>Aquí aparecerán los domingos de este grupo cuando se programen.</Text>
              </View>
            ) : (
              <View style={columnas >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {fechas.map((f) => (
                  <TarjetaLista key={f} icono={info.icono || 'calendar'} titulo={fechaBonita(f)} subtitulo={info.repasoDe ? 'Repaso de la mañana' : 'Cuidado de bebés'} etiqueta={f < hoy ? 'Ya pasó' : null} detalle={info.repasoDe ? textoRepaso(f) : null} asignado={textoAsignado(f)} categoria={grupo} isDark={isDark} ancho={columnas >= 2 ? '48.5%' : '100%'} onPress={() => navigation.navigate('DomingoDetalle', { grupo, fecha: f })} />
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: DETALLE DE UN DOMINGO (cuneros y grupos de la tarde)
// ==========================================
function DomingoDetalleScreen({ route, navigation }) {
  const { grupo, fecha } = route.params;
  const info = GRUPOS_INFO[grupo] || {};
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const theme = getThemeColors(grupo, isDark);
  const paletaGrupo = PALETA_MENU[isDark ? 'oscuro' : 'claro'][grupo] || PALETA_MENU[isDark ? 'oscuro' : 'claro']['Niños'];
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const cerrarAlerta = () => setAlerta({ ...alerta, visible: false });
  const [filasDia, setFilasDia] = useState([]);
  const [asignacion, setAsignacion] = useState(null);
  const [repaso, setRepaso] = useState(null);
  const [mostrarLista, setMostrarLista] = useState(false);
  const [mostrarApoyo, setMostrarApoyo] = useState(false);
  const [maestrosElegibles, setMaestrosElegibles] = useState([]);
  const [mapaNombres, setMapaNombres] = useState({});
  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u);
  const fechaBonita = (() => {
    const t = new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  })();

  useEffect(() => {
    cargarMapaNombres().then(setMapaNombres);
    (async () => {
      const { data } = await supabase.from('clases_asignadas').select('*').eq('fecha', fecha).eq('grupo', grupo);
      const filas = data || [];
      setFilasDia(filas);
      const yo = (usuarioActivoGlobal || '').toLowerCase();
      setAsignacion(filas.find((r) => (r.nombre_usuario || '').toLowerCase() === yo) || filas[0] || null);
      const { data: lista } = await supabase.rpc('nombres_publicos');
      setMaestrosElegibles((lista || []).filter((m) => m.elegible_clases_ninos));
      if (info.repasoDe) setRepaso(await clasesDeRepaso(info.repasoDe, fecha));
    })();
  }, [grupo, fecha]);

  function abrirApoyo() {
    const aviso = (mensaje) => setAlerta({ visible: true, titulo: 'Aviso', mensaje, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main });
    if (!asignacion) return aviso('Este domingo todavía no tiene a nadie asignado, así que no se puede pedir apoyo.');
    if (rolUsuarioActivoGlobal !== 'administrador' && asignacion.nombre_usuario.toLowerCase() !== usuarioActivoGlobal.toLowerCase()) return aviso('Solo la persona asignada a este domingo puede pedir apoyo.');
    setMostrarApoyo(true);
  }

  const enviarSolicitud = async (opciones = {}) => {
    const { destino = null, tipo = null, fechaIntercambioId = null } = opciones;
    setMostrarApoyo(false);
    const mostrar = (titulo, mensaje) => setTimeout(() => setAlerta({ visible: true, titulo, mensaje, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
    const { data: existente } = await supabase.from('solicitudes_sustitucion').select('id').eq('clase_asignada_id', asignacion.id).eq('estado', 'Pendiente');
    if (existente && existente.length > 0) return mostrar('Ya existe', 'Ya hay una solicitud de apoyo pendiente para este domingo.');
    const { error } = await supabase.from('solicitudes_sustitucion').insert([
      {
        mes_anio: asignacion.mes_anio,
        titulo_tema: new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }),
        grupo_clase: grupo,
        maestro_solicitante: asignacion.nombre_usuario,
        clase_asignada_id: asignacion.id,
        fecha_referencia: fecha,
        maestro_destino: destino,
        tipo_intercambio: tipo,
        clase_asignada_id_intercambio: fechaIntercambioId,
      },
    ]);
    if (error) mostrar('Error', error.message);
    else mostrar('Enviado', destino ? 'Tu solicitud se envió directamente a esa persona.' : 'Tu solicitud ya aparece en las Solicitudes de Apoyo.');
  };

  const Seccion = ({ titulo, texto }) => {
    if (!texto) return null;
    return (
      <View style={styles.seccionDetalle}>
        <Text style={[styles.seccionTitulo, { color: theme.textDark }]}>{titulo}</Text>
        <Text style={[styles.seccionTexto, { color: colors.textMain }]}>{texto}</Text>
      </View>
    );
  };
  const BloqueClase = ({ etiqueta, dato }) => (
    <View style={{ backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, padding: 20, marginBottom: 14 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: theme.textDark, marginBottom: 6 }}>{etiqueta.toUpperCase()}</Text>
      {dato ? (
        <>
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textMain }}>{dato.clase.titulo_clase}</Text>
          {dato.clase.texto_base ? <Text style={[styles.detalleBase, { color: colors.textSub, marginBottom: 12 }]}>Base bíblica: {dato.clase.texto_base}</Text> : null}
          <Seccion titulo="Objetivo" texto={dato.clase.objetivo} />
          <Seccion titulo="Puntos clave" texto={dato.clase.puntos_clave} />
          <Seccion titulo="Versículo a memorizar" texto={dato.clase.versiculo_memoria} />
        </>
      ) : (
        <Text style={{ fontSize: 14, color: colors.textSub }}>Esta clase de la mañana aún no está cargada.</Text>
      )}
    </View>
  );
  const nombresDia = [...new Set(filasDia.map((r) => nombreDe(r.nombre_usuario)))];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 5, paddingBottom: 30, width: '95%', maxWidth: 850, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.detalleTitleMain, { color: colors.textMain }]}>{fechaBonita}</Text>
        <Text style={[styles.detalleSubtitle, { color: theme.textDark }]}>
          {grupo} • {info.turno} • {info.edades}
        </Text>
        {nombresDia.length > 0 ? <Text style={[styles.detalleBase, { color: colors.textSub }]}>Asignado a: {nombresDia.join(', ')}</Text> : null}
        <TouchableOpacity onPress={() => setMostrarLista(true)} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 999, backgroundColor: paletaGrupo.fondo }}>
          <Feather name="check-circle" size={18} color={paletaGrupo.texto} />
          <Text style={{ color: paletaGrupo.texto, fontWeight: '700', fontSize: 14 }}>Tomar lista</Text>
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

        {info.cuidado ? (
          <View style={{ backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, padding: 20, marginBottom: 14 }}>
            <Feather name="heart" size={22} color={theme.textDark} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textMain, marginTop: 8 }}>Este domingo te toca cubrir cuneros</Text>
            <Text style={{ fontSize: 14, color: colors.textSub, marginTop: 4, lineHeight: 20 }}>En este grupo no se da clase: se cuida a los bebés. Recuerda tomar lista de los que asistan.</Text>
          </View>
        ) : null}
        {info.repasoDe ? (
          <>
            <Text style={{ fontSize: 14, color: colors.textSub, marginBottom: 12, lineHeight: 20 }}>En la tarde se repasan las dos últimas clases de {info.repasoDe} de la mañana. Prepara tu propio material.</Text>
            <BloqueClase etiqueta="Clase del domingo anterior" dato={repaso && repaso.anterior} />
            <BloqueClase etiqueta="Clase de este domingo" dato={repaso && repaso.actual} />
          </>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
          <BotonChico icono="life-buoy" texto="Solicitar apoyo" categoria={grupo} isDark={isDark} onPress={abrirApoyo} />
        </View>
      </ScrollView>
      <AlertaPersonalizada {...alerta} />
      <ModalSolicitarApoyo visible={mostrarApoyo} tipoItem="clase" item={asignacion} maestrosElegibles={maestrosElegibles} usuarioPropio={usuarioActivoGlobal} isDark={isDark} onCancelar={() => setMostrarApoyo(false)} onConfirmar={enviarSolicitud} />
      <ModalAsistencia visible={mostrarLista} onCerrar={() => setMostrarLista(false)} fecha={fecha} grupo={grupo} isDark={isDark} usuario={usuarioActivoGlobal} />
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: CORITOS (lista completa con buscador y reproductor abajo)
// ==========================================
function CoritosScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Coritos'];
  const rep = useReproductor();
  const [coritos, setCoritos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [letra, setLetra] = useState(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('coritos').select('*').order('titulo', { ascending: true });
      setCoritos(data || []);
      setCargando(false);
    })();
  }, []);

  const visibles = coritos.filter((c) => sinAcentos(c.titulo).includes(sinAcentos(busqueda)));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <View style={{ width: '95%', maxWidth: 850, flex: 1 }}>
        <View style={[styles.headerRowSpaceBetween, { alignItems: 'center' }]}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.title, { color: colors.textMain }]}>Coritos</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>Escúchalos y apréndelos</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 999, paddingHorizontal: 16, marginBottom: 12 }}>
          <Feather name="search" size={18} color={colors.textSub} />
          <TextInput style={{ flex: 1, fontSize: 15, color: colors.inputText, paddingVertical: 12, outlineStyle: 'none' }} placeholder="Buscar corito" placeholderTextColor={colors.textSub} value={busqueda} onChangeText={setBusqueda} />
          {busqueda ? (
            <TouchableOpacity onPress={() => setBusqueda('')} style={{ padding: 4 }} accessibilityLabel="Borrar búsqueda">
              <Feather name="x-circle" size={18} color={colors.textSub} />
            </TouchableOpacity>
          ) : null}
        </View>

        {cargando ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={paleta.texto} />
          </View>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 10 }}>
            {visibles.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                <Feather name="music" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
                <Text style={[styles.emptyTitle, { color: colors.textMain }]}>{coritos.length === 0 ? 'Aún no hay coritos' : 'Sin resultados'}</Text>
                <Text style={[styles.emptyText, { color: colors.textSub }]}>{coritos.length === 0 ? 'Aquí aparecerán los coritos cuando se suban.' : 'Prueba con otra palabra.'}</Text>
              </View>
            ) : (
              visibles.map((c) => <FilaCorito key={c.id} corito={c} rep={rep} lista={visibles} onLetra={setLetra} isDark={isDark} />)
            )}
          </ScrollView>
        )}
        <View style={{ paddingTop: 6, paddingBottom: 12 }}>
          <BarraReproductor rep={rep} isDark={isDark} lista={visibles} onLetra={setLetra} />
        </View>
      </View>
      <ModalLetra corito={letra} onCerrar={() => setLetra(null)} isDark={isDark} />
    </SafeAreaView>
  );
}

// ==========================================
// PANTALLA: SOLICITUDES DE APOYO (TABLÓN)
// ==========================================
function TablonScreen({ navigation, route }) {
  const { isDark } = useContext(ThemeContext);
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mapaNombres, setMapaNombres] = useState({});
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar' });
  const colors = getColors(isDark);
  const soloGrupo = route?.params?.soloGrupo;
  const excluirGrupo = route?.params?.excluirGrupo;
  const solicitudId = route?.params?.solicitudId;
  const scrollRef = useRef(null);
  const yaDesplazado = useRef(false);
  const [miPerfil, setMiPerfil] = useState({});
  const [ofertas, setOfertas] = useState([]);
  const [ofreciendo, setOfreciendo] = useState(null);
  const [misFechas, setMisFechas] = useState([]);
  const [cargandoMisFechas, setCargandoMisFechas] = useState(false);
  const [avisoOferta, setAvisoOferta] = useState('');

  const [refrescando, setRefrescando] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      obtenerSolicitudes();
      (async () => {
        const { data } = await supabase.rpc('nombres_publicos');
        const mapa = {};
        (data || []).forEach((m) => {
          mapa[m.nombre_usuario.toLowerCase()] = m.nombre_completo;
        });
        setMapaNombres(mapa);
        setMiPerfil((data || []).find((m) => (m.nombre_usuario || '').toLowerCase() === (usuarioActivoGlobal || '').toLowerCase()) || {});
      })();
    }, []),
  );

  const onRefresh = React.useCallback(async () => {
    setRefrescando(true);
    await obtenerSolicitudes();
    setRefrescando(false);
  }, []);

  const nombreBonito = (usuario) => ponerMayusculas(mapaNombres[(usuario || '').toLowerCase()] || usuario);

  function cerrarAlerta() {
    setAlerta({ ...alerta, visible: false });
  }

  async function obtenerSolicitudes() {
    const hoy = fechaISO(new Date());
    let consulta = supabase.from('solicitudes_sustitucion').select('*').order('creado_en', { ascending: false });
    if (soloGrupo) {
      consulta = consulta.eq('grupo_clase', soloGrupo);
    }
    if (excluirGrupo) {
      consulta = consulta.neq('grupo_clase', excluirGrupo).neq('grupo_clase', 'Anexo');
    }
    consulta = consulta.or(`fecha_referencia.is.null,fecha_referencia.gte.${hoy}`);
    let { data } = await consulta;
    if (rolUsuarioActivoGlobal !== 'administrador') {
      const yo = (usuarioActivoGlobal || '').toLowerCase();
      const { data: lista } = await supabase.rpc('nombres_publicos');
      const yoInfo = (lista || []).find((m) => (m.nombre_usuario || '').toLowerCase() === yo) || {};
      const { data: misClases } = await supabase.from('clases_asignadas').select('id').ilike('coordinador', usuarioActivoGlobal);
      const idsCoord = (misClases || []).map((c) => c.id);
      data = (data || []).filter((s) => {
                if ((s.maestro_solicitante || '').toLowerCase() === yo || (s.maestro_suplente || '').toLowerCase() === yo) return true;
        if (s.clase_asignada_id && (idsCoord.includes(s.clase_asignada_id) || puedeArea('ninos'))) return true;
        if (s.grupo_clase === 'Anexo' && puedeArea('anexo')) return true;
        if (s.maestro_destino) return s.maestro_destino.toLowerCase() === yo;
        return s.grupo_clase === 'Predicaciones' ? !!yoInfo.elegible_predicaciones : s.grupo_clase === 'Anexo' ? !!yoInfo.elegible_anexo : !!yoInfo.elegible_clases_ninos;
      });
    }
        const listaSol = data || [];
    if (listaSol.length > 0) {
      const { data: of } = await supabase.from('ofertas_intercambio').select('*').in('solicitud_id', listaSol.map((s) => s.id)).order('creado_en', { ascending: true });
      setOfertas(of || []);
    } else setOfertas([]);
    setSolicitudes(listaSol);
    setCargando(false);
  }

  // Solo ve el botón Aceptar quien realmente puede cubrir: no es su propia solicitud y es el destinatario o es elegible
  const puedeAceptar = (sol) => {
    const yo = (usuarioActivoGlobal || '').toLowerCase();
    if ((sol.maestro_solicitante || '').toLowerCase() === yo) return false;
    if (sol.maestro_destino) return sol.maestro_destino.toLowerCase() === yo;
    return sol.grupo_clase === 'Predicaciones' ? !!miPerfil.elegible_predicaciones : sol.grupo_clase === 'Anexo' ? !!miPerfil.elegible_anexo : !!miPerfil.elegible_clases_ninos;
  };

    // Solicitud general en la que se busca intercambio: quien responde propone una de sus fechas
  const esBuscaIntercambio = (sol) => sol.tipo_intercambio === 'intercambio' && !sol.maestro_destino;
  const yoMin = () => (usuarioActivoGlobal || '').toLowerCase();
  const ofertasDe = (sol) => ofertas.filter((o) => o.solicitud_id === sol.id && ofertaVigente(o));
  const miOferta = (sol) => ofertasDe(sol).find((o) => (o.ofertante || '').toLowerCase() === yoMin());
  // Quien pidió el apoyo decide; un administrador también puede decidir por él
    const puedeResponderOfertas = (sol) => (sol.maestro_solicitante || '').toLowerCase() === yoMin() || rolUsuarioActivoGlobal === 'administrador' || (!!sol.clase_asignada_id && puedeArea('ninos')) || (sol.grupo_clase === 'Anexo' && puedeArea('anexo'));

  async function abrirOfrecer(sol) {
    setAvisoOferta('');
    setMisFechas([]);
    setOfreciendo(sol);
    setCargandoMisFechas(true);
    const { data } = await supabase
      .from(tipoApoyo(sol).tabla)
      .select('*')
      .ilike('nombre_usuario', usuarioActivoGlobal)
      .gte('fecha', fechaISO(new Date()))
      .order('fecha', { ascending: true });
    setMisFechas((data || []).filter((f) => f.fecha !== sol.fecha_referencia));
    setCargandoMisFechas(false);
  }

  async function enviarOferta(f) {
    const sol = ofreciendo;
    if (!sol) return;
    const t = tipoApoyo(sol);
    setAvisoOferta('');
    const c1 = await buscarConflictoDia(usuarioActivoGlobal, sol.fecha_referencia, t.ignorar(f.id), t.para, turnoSolicitud(sol));
    if (c1) return setAvisoOferta(`Ya tienes ${c1}, así que no puedes tomar su fecha.`);
    const c2 = await buscarConflictoDia(sol.maestro_solicitante, f.fecha, t.ignorar(sol[t.id]), t.para, turnoFila(f));
    if (c2) return setAvisoOferta(`${nombreBonito(sol.maestro_solicitante)} ya tiene ${c2}. Elige otra fecha.`);
    const { error } = await supabase.from('ofertas_intercambio').insert([{ solicitud_id: sol.id, ofertante: usuarioActivoGlobal, fecha_ofrecida_id: String(f.id), fecha_ofrecida: f.fecha, detalle: t.detalle(f) }]);
    if (error) return setAvisoOferta('No se pudo enviar: ' + error.message);
    setOfreciendo(null);
    const theme = getThemeColors(sol.grupo_clase, isDark);
    mostrarMensaje(`Oferta enviada · ${nombreBonito(sol.maestro_solicitante)} tiene ${HORAS_OFERTA} horas para responder`);
    obtenerSolicitudes();
  }

  function retirarOferta(sol, o) {
    const theme = getThemeColors(sol.grupo_clase, isDark);
    setAlerta({
      visible: true,
      titulo: 'Retirar oferta',
      mensaje: '¿Ya no quieres ofrecer esta fecha?',
      isDark: isDark,
      themeColor: theme.main,
      textoConfirmar: 'Sí, retirar',
      onCancelar: cerrarAlerta,
      onConfirmar: async () => {
        cerrarAlerta();
        await supabase.from('ofertas_intercambio').delete().eq('id', o.id).eq('estado', 'Pendiente');
        obtenerSolicitudes();
      },
    });
  }

  function responderOferta(sol, o, aceptar) {
    const theme = getThemeColors(sol.grupo_clase, isDark);
    const esMia = (sol.maestro_solicitante || '').toLowerCase() === yoMin();
    const quien = esMia ? 'tú tomas' : `${nombreBonito(sol.maestro_solicitante)} toma`;
    const aviso = (titulo, mensaje) => setTimeout(() => setAlerta({ visible: true, titulo, mensaje, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
    setAlerta({
      visible: true,
      titulo: aceptar ? 'Aceptar intercambio' : 'Rechazar oferta',
      mensaje: aceptar ? `${nombreBonito(o.ofertante)} cubre el ${fechaLargaOferta(sol.fecha_referencia)} y ${quien} el ${fechaLargaOferta(o.fecha_ofrecida)}${o.detalle ? ' (' + o.detalle + ')' : ''}. ¿Aceptas?` : `¿Rechazas la oferta de ${nombreBonito(o.ofertante)}? La solicitud seguirá abierta para otros.`,
      isDark: isDark,
      themeColor: theme.main,
      textoConfirmar: aceptar ? 'Aceptar' : 'Rechazar',
      onCancelar: cerrarAlerta,
      onConfirmar: async () => {
        cerrarAlerta();
        const ahora = new Date().toISOString();
        if (!aceptar) {
          await supabase.from('ofertas_intercambio').update({ estado: 'Rechazada', respondido_en: ahora, respondido_por: usuarioActivoGlobal }).eq('id', o.id);
          obtenerSolicitudes();
          return;
        }
        if (!ofertaVigente(o)) {
          aviso('Oferta vencida', `Esta oferta ya pasó las ${HORAS_OFERTA} horas.`);
          obtenerSolicitudes();
          return;
        }
        const t = tipoApoyo(sol);
        const { data: otro } = await supabase
          .from(t.tabla)
          .select('*')
          .eq('id', o.fecha_ofrecida_id)
          .maybeSingle();
        if (!otro || (otro.nombre_usuario || '').toLowerCase() !== (o.ofertante || '').toLowerCase()) {
          aviso('No se puede aceptar', `Esa fecha ya no le pertenece a ${nombreBonito(o.ofertante)}.`);
          return;
        }
        const c1 = await buscarConflictoDia(o.ofertante, sol.fecha_referencia, t.ignorar(otro.id), t.para, turnoSolicitud(sol));
        if (c1) return aviso('No se puede aceptar', `${nombreBonito(o.ofertante)} ya tiene ${c1}.`);
        const c2 = await buscarConflictoDia(sol.maestro_solicitante, otro.fecha, t.ignorar(sol[t.id]), t.para, turnoFila(otro));
        if (c2) return aviso('No se puede aceptar', `${nombreBonito(sol.maestro_solicitante)} ya tiene ${c2}.`);
                const r = await aplicarCambio(sol, o.id);
        if (r.noDisponible) aviso('Ya no está disponible', 'Esta solicitud ya fue cubierta.');
        else if (r.motivo) aviso('No se puede aceptar', r.motivo);
        else if (r.error) aviso('Error', 'No se pudo completar. Revisa tu conexión e intenta de nuevo.');
        else aviso('¡Listo!', 'Se hizo el intercambio de fechas.');
        obtenerSolicitudes();
      },
    });
  }

  function cancelarSolicitud(solicitudId, grupoClase, solicitante) {
    const theme = getThemeColors(grupoClase, isDark);
    const esMia = (solicitante || '').toLowerCase() === yoMin();
    setAlerta({
      visible: true,
      titulo: 'Cancelar',
      mensaje: esMia ? '¿Ya no necesitas el apoyo?' : `¿Cancelar la solicitud de ${nombreBonito(solicitante)}? Se quitará del tablón y de los avisos.`,
      isDark: isDark,
      themeColor: theme.main,
      textoConfirmar: 'Sí, cancelar',
      onCancelar: cerrarAlerta,
      onConfirmar: async () => {
        cerrarAlerta();
        const { data, error } = await supabase.from('solicitudes_sustitucion').delete().eq('id', solicitudId).select('id');
        if (error || !data || data.length === 0) setTimeout(() => setAlerta({ visible: true, titulo: 'No se pudo cancelar', mensaje: 'Revisa tu conexión e intenta de nuevo.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
        else mostrarMensaje('Solicitud cancelada');
        obtenerSolicitudes();
      },
    });
  }

  // Si la clase ya había sido cubierta antes, el titular original no cambia: se conserva el primero
  async function titularOriginal(tabla, id, respaldo) {
    const { data } = await supabase.from(tabla).select('usuario_original').eq('id', id).single();
    return (data && data.usuario_original) || respaldo;
  }

  function aceptarSustitucion(solicitud) {
    const theme = getThemeColors(solicitud.grupo_clase, isDark);
    setAlerta({
      visible: true,
      titulo: 'Confirmar',
      mensaje: `¿Aceptas apoyar con "${solicitud.titulo_tema}"?`,
      isDark: isDark,
      themeColor: theme.main,
      textoConfirmar: 'Aceptar',
      onCancelar: cerrarAlerta,
      onConfirmar: async () => {
        cerrarAlerta();
        if ((solicitud.maestro_solicitante || '').toLowerCase() === usuarioActivoGlobal.toLowerCase()) {
          setTimeout(() => setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'No puedes aceptar tu propia solicitud.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
          return;
        }
        if (!solicitud.maestro_destino) {
          const { data: lista } = await supabase.rpc('nombres_publicos');
          const yo = (lista || []).find((m) => (m.nombre_usuario || '').toLowerCase() === usuarioActivoGlobal.toLowerCase()) || {};
          const esPred = solicitud.grupo_clase === 'Predicaciones';
          const esAnexo = solicitud.grupo_clase === 'Anexo';
          if (!(esPred ? yo.elegible_predicaciones : esAnexo ? yo.elegible_anexo : yo.elegible_clases_ninos)) {
            setTimeout(() => setAlerta({ visible: true, titulo: 'No se puede aceptar', mensaje: esPred ? 'Esta solicitud es solo para personas habilitadas para predicaciones.' : esAnexo ? 'Esta solicitud es solo para personas habilitadas para el anexo.' : 'Esta solicitud es solo para personas habilitadas para clases de niños.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
            return;
          }
        }
        if (solicitud.programa_servicio_id || solicitud.clase_asignada_id || solicitud.anexo_rol_id) {
          const t = tipoApoyo(solicitud);
          const esIntercambio = solicitud.tipo_intercambio === 'intercambio';
          const idOtro = solicitud[t.idOtro];
          let fechaOtra = null;
          let filaOtra = null;
          if (esIntercambio && idOtro) {
            const { data: otro } = await supabase
              .from(t.tabla)
              .select('*')
              .eq('id', idOtro)
              .single();
            fechaOtra = otro ? otro.fecha : null;
            filaOtra = otro || null;
          }
          const ignAceptante = esIntercambio && idOtro ? t.ignorar(idOtro) : {};
          const c1 = await buscarConflictoDia(usuarioActivoGlobal, solicitud.fecha_referencia, ignAceptante, t.para, turnoSolicitud(solicitud));
          if (c1) {
            setTimeout(() => setAlerta({ visible: true, titulo: 'No se puede aceptar', mensaje: `Ya tienes ${c1}.`, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
            return;
          }
          if (fechaOtra) {
            const ignSolicitante = t.ignorar(solicitud[t.id]);
            const c2 = await buscarConflictoDia(solicitud.maestro_solicitante, fechaOtra, ignSolicitante, t.para, turnoFila(filaOtra));
            if (c2) {
              setTimeout(() => setAlerta({ visible: true, titulo: 'No se puede aceptar', mensaje: `${nombreBonito(solicitud.maestro_solicitante)} ya tiene ${c2} en la fecha que tomaría con el intercambio.`, onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
              return;
            }
          }
        }
                        const r = await aplicarCambio(solicitud, null);
        if (r.noDisponible) {
          setTimeout(() => setAlerta({ visible: true, titulo: 'Ya no está disponible', mensaje: 'Alguien más ya aceptó esta solicitud.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
          obtenerSolicitudes();
          return;
        }
        if (r.motivo || r.error) {
          setTimeout(() => setAlerta({ visible: true, titulo: 'No se puede aceptar', mensaje: r.motivo || 'No se pudo completar. Revisa tu conexión e intenta de nuevo.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: theme.main }), 500);
        } else {
          mostrarMensaje('¡Gracias! Ya quedaste asignado');
        }
        obtenerSolicitudes();
      },
    });
  }

    // La base de datos revisa las reglas y hace el cambio (función aplicar_apoyo).
  // ofertaId = null: quien tiene la sesión cubre. ofertaId = id: se acepta esa oferta de intercambio.
  async function aplicarCambio(solicitud, ofertaId) {
    const { data: motivo, error } = await supabase.rpc('aplicar_apoyo', { p_solicitud: solicitud.id, p_oferta: ofertaId });
    if (error) return { error };
    if (motivo === 'Alguien más ya aceptó esta solicitud.') return { noDisponible: true };
    if (motivo) return { motivo };
    return {};
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <View style={{ width: '95%', maxWidth: 850, flex: 1, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5, justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={[styles.headerSoloText, { flex: 1 }]}>
            <Text style={[styles.titleMini, { color: colors.textMain }]}>SOLICITUDES DE APOYO</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>Maestros que necesitan cobertura</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        {cargando ? (
          <View style={{ width: '95%', maxWidth: 850, alignSelf: 'center', marginTop: 10 }}>
            <Esqueleto isDark={isDark} filas={3} conFecha={false} />
          </View>
        ) : (
          <ScrollView ref={scrollRef} style={styles.listContainer} refreshControl={<RefreshControl refreshing={refrescando} onRefresh={onRefresh} tintColor={colors.textSub} />}>
            {solicitudes.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                <Feather name="check-circle" size={40} color={colors.textSub} style={{ marginBottom: 15 }} />
                <Text style={[styles.emptyTitle, { color: colors.textMain }]}>Todo cubierto</Text>
                <Text style={[styles.emptyText, { color: colors.textSub }]}>No hay maestros solicitando apoyo en este momento.</Text>
              </View>
            ) : (
              solicitudes.map((solicitud) => {
                const theme = getThemeColors(solicitud.grupo_clase, isDark);
                return (
                  <View
                    key={solicitud.id}
                    onLayout={(e) => {
                      if (solicitudId && solicitud.id === solicitudId && !yaDesplazado.current && scrollRef.current) {
                        yaDesplazado.current = true;
                        scrollRef.current.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 10), animated: true });
                      }
                    }}
                    style={[styles.card, styles.cardLight, { backgroundColor: theme.bgLight, borderColor: solicitud.id === solicitudId ? theme.textDark : 'transparent', borderWidth: solicitud.id === solicitudId ? 2 : 1, opacity: solicitud.estado === 'Cubierta' ? 0.6 : 1 }]}
                  >
                    <View style={styles.textContainer}>
                      <Text style={[styles.topicTitle, { color: colors.textMain }]}>{nombreBonito(solicitud.maestro_solicitante)} pide apoyo</Text>
                      <Text style={[styles.topicSubtitle, { color: theme.textDark, fontWeight: 'bold' }]}>Grupo: {solicitud.grupo_clase}</Text>
                      <Text style={[styles.topicSubtitle, { color: colors.textSub }]}>{solicitud.mes_anio}</Text>
                                            <Text style={[styles.topicSubtitle, { color: colors.textMain }]}>{solicitud.titulo_tema}</Text>
                      {solicitud.creado_en ? <Text style={[styles.topicSubtitle, { color: colors.textSub, fontSize: 12.5, marginTop: 4 }]}>Enviada: {fechaHoraCorta(solicitud.creado_en)}</Text> : null}
                      {solicitud.maestro_destino && (
                        <Text style={[styles.topicSubtitle, { color: colors.textSub, fontStyle: 'italic' }]}>
                          Para: {nombreBonito(solicitud.maestro_destino)}
                                                    {solicitud.tipo_intercambio === 'intercambio' ? ' • Intercambio de fechas' : ''}
                        </Text>
                      )}
                      {esBuscaIntercambio(solicitud) && solicitud.estado === 'Pendiente' && <Text style={[styles.topicSubtitle, { color: colors.textSub, fontStyle: 'italic' }]}>Busca intercambio de fechas</Text>}
                      {solicitud.estado === 'Pendiente' && miOferta(solicitud) && (
                        <Text style={[styles.topicSubtitle, { color: colors.textMain, marginTop: 6 }]}>
                          Ofreciste: {fechaLargaOferta(miOferta(solicitud).fecha_ofrecida)}
                          {miOferta(solicitud).detalle ? ' • ' + miOferta(solicitud).detalle : ''}
                        </Text>
                      )}
                      {solicitud.estado === 'Pendiente' &&
                        puedeResponderOfertas(solicitud) &&
                        ofertasDe(solicitud).map((o) => (
                          <View key={o.id} style={{ marginTop: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardBg }}>
                            <Text style={{ color: colors.textMain, fontSize: 14, fontWeight: 'bold' }}>
                              {nombreBonito(o.ofertante)} {(solicitud.maestro_solicitante || '').toLowerCase() === yoMin() ? 'te ofrece' : 'ofrece'} a cambio:
                            </Text>
                            <Text style={{ color: colors.textMain, fontSize: 14, marginTop: 2 }}>
                              {fechaLargaOferta(o.fecha_ofrecida)}
                              {o.detalle ? ' • ' + o.detalle : ''}
                            </Text>
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 10 }}>
                              <TouchableOpacity style={[styles.cancelarButton, { borderColor: colors.cardBorder }]} onPress={() => responderOferta(solicitud, o, false)}>
                                <Text style={[styles.cancelarButtonText, { color: colors.textSub }]}>Rechazar</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={[styles.aceptarDiscreto, { backgroundColor: theme.main }]} onPress={() => responderOferta(solicitud, o, true)}>
                                <Text style={styles.aceptarDiscretoText}>Aceptar</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 15 }}>
                      {((solicitud.maestro_solicitante || '').toLowerCase() === yoMin() || rolUsuarioActivoGlobal === 'administrador') && solicitud.estado === 'Pendiente' && (
                        <TouchableOpacity style={[styles.cancelarButton, { borderColor: colors.cardBorder }]} onPress={() => cancelarSolicitud(solicitud.id, solicitud.grupo_clase, solicitud.maestro_solicitante)}>
                          <Text style={[styles.cancelarButtonText, { color: colors.textSub }]}>Cancelar</Text>
                        </TouchableOpacity>
                      )}
                      {solicitud.estado === 'Pendiente' ? (
                                                puedeAceptar(solicitud) && esBuscaIntercambio(solicitud) ? (
                          miOferta(solicitud) ? (
                            <TouchableOpacity style={[styles.cancelarButton, { borderColor: colors.cardBorder }]} onPress={() => retirarOferta(solicitud, miOferta(solicitud))}>
                              <Text style={[styles.cancelarButtonText, { color: colors.textSub }]}>Retirar oferta</Text>
                            </TouchableOpacity>
                          ) : (
                            <>
                              <TouchableOpacity style={[styles.cancelarButton, { borderColor: colors.cardBorder }]} onPress={() => aceptarSustitucion(solicitud)}>
                                <Text style={[styles.cancelarButtonText, { color: colors.textSub }]}>Solo cubrir</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={[styles.aceptarDiscreto, { backgroundColor: theme.main }]} onPress={() => abrirOfrecer(solicitud)}>
                                <Text style={styles.aceptarDiscretoText}>Ofrecer fecha</Text>
                              </TouchableOpacity>
                            </>
                          )
                        ) : puedeAceptar(solicitud) ? (
                          <TouchableOpacity style={[styles.aceptarDiscreto, { backgroundColor: theme.main }]} onPress={() => aceptarSustitucion(solicitud)}>
                            <Text style={styles.aceptarDiscretoText}>Aceptar Apoyo</Text>
                          </TouchableOpacity>
                        ) : (
                          <Text style={{ color: colors.textSub, fontStyle: 'italic', padding: 8 }}>Esperando apoyo</Text>
                        )
                      ) : (
                        <Text style={{ color: theme.textDark, fontStyle: 'italic', padding: 8, fontWeight: 'bold' }}>Cubierta por {nombreBonito(solicitud.maestro_suplente)}</Text>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        )}
      </View>
            <Modal visible={!!ofreciendo} transparent animationType="fade">
        <View style={[styles.modalOverlay, { justifyContent: 'flex-start', paddingTop: 40 }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
            <Text style={[styles.title, { color: colors.textMain, marginBottom: 15 }]}>Ofrecer fecha</Text>
            <Text style={{ color: colors.textSub, marginBottom: 15 }}>
              Cubrirás a {ofreciendo ? nombreBonito(ofreciendo.maestro_solicitante) : ''} el {ofreciendo ? fechaLargaOferta(ofreciendo.fecha_referencia) : ''}. ¿Cuál de tus fechas le das a cambio?
            </Text>
            {cargandoMisFechas ? (
              <ActivityIndicator color={colors.textSub} />
            ) : misFechas.length === 0 ? (
              <Text style={{ color: colors.textSub, fontSize: 13 }}>No tienes fechas próximas para ofrecer. Puedes usar «Solo cubrir».</Text>
            ) : (
              <ScrollView style={{ maxHeight: 220 }}>
                {misFechas.map((f) => (
                  <TouchableOpacity key={f.id} onPress={() => enviarOferta(f)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.cardBorder }}>
                    <Text style={{ color: colors.textMain, fontSize: 14 }}>
                      {fechaLargaOferta(f.fecha)} • {ofreciendo ? tipoApoyo(ofreciendo).detalle(f) : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            {avisoOferta ? <Text style={{ color: '#C97A7A', marginTop: 14, fontSize: 13 }}>{avisoOferta}</Text> : null}
            <TouchableOpacity onPress={() => setOfreciendo(null)} style={{ marginTop: 20, alignItems: 'center', paddingVertical: 8 }}>
              <Text style={{ color: colors.textSub, fontSize: 14 }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <AlertaPersonalizada {...alerta} />
    </SafeAreaView>
  );
}

// ==========================================
// ==========================================
// PANTALLA: ADMIN
// ==========================================
function AdminScreen({ navigation, route }) {
  const { isDark } = useContext(ThemeContext);
    // Sin "seccion" se ven las tarjetas; con "seccion" se abre esa categoría con sus opciones plegadas
  // El admin general ve todas; el encargado de niños solo «Clases de niños» y entra directo
  const esAdminGeneral = rolUsuarioActivoGlobal === 'administrador';
  const seccionesPermitidas = Object.keys(SECCIONES_ADMIN).filter((k) => esAdminGeneral || (k === 'clases' && puedeArea('ninos')) || (k === 'peticiones' && puedeArea('peticiones')) || (k === 'jovenes' && puedeArea('jovenes')) || (k === 'anexo' && puedeArea('anexo')) || (k === 'bautismos' && puedeArea('anexo')));
  const seccionPedida = route?.params?.seccion;
  const seccion = seccionesPermitidas.includes(seccionPedida) ? seccionPedida : seccionesPermitidas.length === 1 ? seccionesPermitidas[0] : null;
  const columnasAdmin = useColumnas();
  const [opcionAbierta, setOpcionAbierta] = useState(null);
  const alternarOpcion = (id) => setOpcionAbierta((actual) => (actual === id ? null : id));
  const opc = (id) => ({ id, abierta: opcionAbierta === id, onAlternar: alternarOpcion, categoria: seccion ? SECCIONES_ADMIN[seccion].categoria : 'Usuarios', isDark });
  const volverAdmin = () => {
    if (navigation.canGoBack()) navigation.goBack();
        else if (seccion && seccionesPermitidas.length > 1) navigation.replace('Admin');
    else navigation.navigate('MenuPrincipal');
  };
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [usuarioGenerado, setUsuarioGenerado] = useState('');
  const [pinGenerado, setPinGenerado] = useState('');
  const [esAdmin, setEsAdmin] = useState(false);
  const [elegibleClases, setElegibleClases] = useState(false);
  const [elegiblePredicaciones, setElegiblePredicaciones] = useState(false);
  const [elegiblePresidir, setElegiblePresidir] = useState(false);
    const [elegibleMesa, setElegibleMesa] = useState(false);
  const [elegibleAnexo, setElegibleAnexo] = useState(false);
  const [encargadoAlta, setEncargadoAlta] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [maestros, setMaestros] = useState([]);
  const [equipoSeleccionadoAdmin, setEquipoSeleccionadoAdmin] = useState(null);
  const [maestroEditando, setMaestroEditando] = useState(null);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '', onConfirmar: null, onCancelar: null, textoConfirmar: 'Aceptar', isDark: isDark });
  const colors = getColors(isDark);
  const [telefono, setTelefono] = useState('');
  const [busquedaUsuario, setBusquedaUsuario] = useState('');
  const [previaRol, setPreviaRol] = useState([]);
  const [cambiosRol, setCambiosRol] = useState(null);
  const [subiendoRol, setSubiendoRol] = useState(false);
  const [mesBuscarRol, setMesBuscarRol] = useState('');
  const [anioBuscarRol, setAnioBuscarRol] = useState('');
  const [resultadosRol, setResultadosRol] = useState([]);
  const [seleccionadosRol, setSeleccionadosRol] = useState([]);
  const [buscandoRol, setBuscandoRol] = useState(false);
  const [eliminandoRol, setEliminandoRol] = useState(false);
  const [previaClases, setPreviaClases] = useState(null);
  const [subiendoClases, setSubiendoClases] = useState(false);
  const [grupoAsistencia, setGrupoAsistencia] = useState('Todos');
  const [mesAsistencia, setMesAsistencia] = useState('');
  const [descargandoAsistencia, setDescargandoAsistencia] = useState(false);
  useEffect(() => {
    obtenerMaestros();
  }, []);

  function cerrarAlerta() {
    setAlerta({ ...alerta, visible: false });
  }

  const procesarNombre = (texto) => {
    setNombreCompleto(texto);
    // Preserva la ñ/Ñ (se descompone en "n" + tilde con NFD) y solo quita acentos del resto de letras
    const usuarioLimpio = texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, (m) => (m === '\u0303' ? m : ''))
      .normalize('NFC')
      .replace(/\s+/g, '');
    setUsuarioGenerado(usuarioSeguro(usuarioLimpio));
    if (!pinGenerado && texto.length > 0) setPinGenerado(Math.floor(1000 + Math.random() * 9000).toString());
    if (texto.length === 0) setPinGenerado('');
  };

  const generarNuevoPin = () => setPinGenerado(Math.floor(1000 + Math.random() * 9000).toString());

  async function obtenerMaestros() {
        if (!esAdminGeneral) {
      const { data } = await supabase.rpc('nombres_publicos');
      return setMaestros(data || []);
    }
    const { data } = await supabase.from('maestros').select('*').order('creado_en', { ascending: false });
    setMaestros(data || []);
  }

  async function registrarMaestro() {
    if (!usuarioGenerado || !pinGenerado) return setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'Escribe el nombre del usuario.', onConfirmar: cerrarAlerta, isDark: isDark });
    setGuardando(true);
    const rolFinal = esAdmin ? 'administrador' : 'maestro';
    const equipoFinal = esAdmin ? 'Administradores' : 'Sin equipo';

    const { data: resultado, error } = await supabase.functions.invoke('registrar-maestro', {
      body: { nombre_usuario: usuarioGenerado, pin_acceso: pinGenerado, rol: rolFinal, equipo: equipoFinal, telefono: telefono, nombre_completo: nombreCompleto, elegible_clases_ninos: elegibleClases, elegible_predicaciones: elegiblePredicaciones },
    });

    if (error || resultado?.error) {
      let detalle = resultado?.error || error?.message || 'Error desconocido.';
      if (error && error.context && typeof error.context.json === 'function') {
        try {
          const cuerpo = await error.context.json();
          detalle = cuerpo.error || cuerpo.message || JSON.stringify(cuerpo);
        } catch (e) {}
      }
      if (/already been registered|already registered/i.test(detalle)) detalle = 'Ya existe un usuario con ese nombre. Prueba con otro nombre o agrega un apellido.';
      setAlerta({ visible: true, titulo: 'Error', mensaje: detalle, onConfirmar: cerrarAlerta, isDark: isDark });
    } else {
      // La Cena del Señor se guarda aparte (la función de alta no conoce estos dos datos)
      if (elegiblePresidir || elegibleMesa || elegibleAnexo || (!esAdmin && encargadoAlta.length > 0)) await supabase.from('maestros').update({ elegible_presidir: elegiblePresidir, elegible_mesa: elegibleMesa, elegible_anexo: elegibleAnexo, encargado: esAdmin ? [] : encargadoAlta }).eq('nombre_usuario', usuarioGenerado);
      mostrarMensaje('Usuario registrado');
      setNombreCompleto('');
      setUsuarioGenerado('');
      setPinGenerado('');
      setTelefono('');
      setEsAdmin(false);
      setElegibleClases(false);
      setElegiblePredicaciones(false);
            setElegiblePresidir(false);
      setElegibleMesa(false);
      setElegibleAnexo(false);
      setEncargadoAlta([]);
      obtenerMaestros();
    }
    setGuardando(false);
  }

  async function guardarEdicion(datos) {
    setMaestroEditando(null);
    setEquipoSeleccionadoAdmin(null);
    await supabase.from('maestros').update({ telefono: datos.telefono, nombre_completo: datos.nombre_completo, elegible_clases_ninos: datos.elegible_clases_ninos, elegible_predicaciones: datos.elegible_predicaciones, elegible_presidir: datos.elegible_presidir, elegible_mesa: datos.elegible_mesa, elegible_anexo: datos.elegible_anexo, encargado: datos.encargado, rol: datos.rol, equipo: datos.equipo }).eq('id', maestroEditando.id);
    obtenerMaestros();
  }

  async function confirmarEliminacion(maestro) {
    if (maestro.nombre_usuario === usuarioActivoGlobal) {
      return setAlerta({ visible: true, titulo: 'Acción Denegada', mensaje: 'No puedes dar de baja tu propia cuenta.', textoConfirmar: 'Entendido', onConfirmar: cerrarAlerta, isDark: isDark });
    }
    const { data } = await supabase.from('maestros').select('id').eq('equipo', maestro.equipo);
    const cantidadEnEquipo = data ? data.length : 0;
    let mensajeAlerta = `¿Estás seguro de eliminar a ${maestro.nombre_usuario}?`;
    if (maestro.equipo !== 'Sin equipo' && maestro.rol !== 'administrador') {
      mensajeAlerta += `\n\n⚠️ El ${maestro.equipo} tiene ${cantidadEnEquipo} miembro(s).`;
    }

    setAlerta({
      visible: true,
      titulo: 'Dar de baja',
      mensaje: mensajeAlerta,
      textoConfirmar: 'Eliminar',
      onCancelar: cerrarAlerta,
      isDark: isDark,
      onConfirmar: async () => {
        cerrarAlerta();
        setEquipoSeleccionadoAdmin(null);
        const { data: resultado, error } = await supabase.functions.invoke('eliminar-maestro', { body: { maestro_id: maestro.id } });
        if (error || resultado?.error) {
          setAlerta({ visible: true, titulo: 'Error', mensaje: resultado?.error || error?.message || 'No se pudo eliminar.', onConfirmar: cerrarAlerta, isDark: isDark });
        }
        obtenerMaestros();
      },
    });
  }

  const compartirWhatsApp = (usuario, pin, equipo, telefono) => {
    const numeroLimpio = (telefono || '').replace(/\D/g, '');
    if (!numeroLimpio) {
      setAlerta({ visible: true, titulo: 'Sin número', mensaje: 'Esta persona no tiene un número celular guardado.', onConfirmar: cerrarAlerta, isDark: isDark, themeColor: '#EFBC68' });
      return;
    }
    const mensaje = `¡Hola! Aquí tienes tus accesos.\n\n👤 Usuario: ${usuario}\n🔑 PIN: ${pin}`;
    Linking.openURL(`https://wa.me/52${numeroLimpio}?text=${encodeURIComponent(mensaje)}`);
  };

  const copiarInfo = async (usuario, pin, equipo) => {
    await Clipboard.setStringAsync(`Usuario: ${usuario}\nPIN: ${pin}`);
    mostrarMensaje('Se copió al portapapeles');
  };

  // Lee el CSV del rol. Formato: Día, Fecha, Hora, Nombre (la fecha solo va en la primera fila de cada día).
  // También acepta el formato anterior (fecha, horario, nombre_usuario). Las demás columnas se ignoran.
  const parsearCSV = (texto) => {
    const lineas = texto
      .replace(/^﻿/, '')
      .replace(/\r/g, '')
      .split('\n')
      .filter((l) => l.trim() !== '');
    if (lineas.length < 2) return { filas: [], errores: ['El archivo está vacío.'] };
    const separador = (lineas[0].match(/;/g) || []).length > (lineas[0].match(/,/g) || []).length ? ';' : ',';
    const partir = (linea) => {
      const celdas = [];
      let actual = '';
      let entreComillas = false;
      for (const c of linea) {
        if (c === '"') entreComillas = !entreComillas;
        else if (c === separador && !entreComillas) {
          celdas.push(actual.trim());
          actual = '';
        } else actual += c;
      }
      celdas.push(actual.trim());
      return celdas;
    };
    const encabezados = partir(lineas[0]).map(normalizarEncabezado);
    const columna = (...nombres) => encabezados.findIndex((h) => nombres.includes(h));
    const iFecha = columna('fecha');
    const iHora = columna('hora', 'horario');
    const iNombre = columna('nombre', 'nombre_usuario', 'usuario');
    const iPreside = columna('preside', 'presidente', 'quien_preside');
    if (iFecha < 0 || iHora < 0 || iNombre < 0) return { filas: [], errores: ['El archivo debe tener las columnas Fecha, Hora y Nombre.'] };
    // Fechas como "01-nov-26", "01/11/2026" o "2026-11-01" se guardan como 2026-11-01
    const MESES = { ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12 };
    const armar = (a, m, d) => {
      const anio = String(a).length === 2 ? `20${a}` : String(a);
      const f = `${anio}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const prueba = new Date(f + 'T00:00:00');
      return !isNaN(prueba.getTime()) && fechaISO(prueba) === f ? f : '';
    };
    const normalizarFecha = (f) => {
      const t = sinAcentos(f).replace(/\./g, '').trim();
      let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (m) return armar(m[1], m[2], m[3]);
      m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
      if (m) return armar(m[3], m[2], m[1]);
      m = t.match(/^(\d{1,2})[\s/-]+(?:de\s+)?([a-z]{3,})[\s/-]+(?:de\s+)?(\d{2}|\d{4})$/);
      if (m && MESES[m[2].slice(0, 3)]) return armar(m[3], MESES[m[2].slice(0, 3)], m[1]);
      return '';
    };
    // Horas como "19:00", "10:00" o "6:00:00 p. m." se guardan como "7:00 pm"
    const normalizarHorario = (h) => {
      const m = (h || '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
        .match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(?:([ap])\.?\s*m\.?)?$/);
      if (!m) return '';
      let hora = parseInt(m[1], 10);
      let ampm = m[3] ? `${m[3]}m` : null;
      if (!ampm) {
        ampm = hora >= 12 ? 'pm' : 'am';
        if (hora > 12) hora -= 12;
        if (hora === 0) hora = 12;
      }
      return `${hora}:${m[2]} ${ampm}`;
    };
    const filas = [];
    const errores = [];
    let fechaActual = '';
    lineas.slice(1).forEach((linea, idx) => {
      const numero = idx + 2;
      const valores = partir(linea);
      const textoFecha = valores[iFecha] || '';
      const textoHora = valores[iHora] || '';
      const nombre = valores[iNombre] || '';
      if (textoFecha) {
        fechaActual = normalizarFecha(textoFecha);
        if (!fechaActual) errores.push(`Fila ${numero}: no se entiende la fecha "${textoFecha}".`);
      }
      if (!textoHora && !nombre) return; // fila vacía o sin datos útiles
      if (!fechaActual) {
        if (!textoFecha) errores.push(`Fila ${numero}: no tiene fecha arriba.`);
        return;
      }
      const horario = normalizarHorario(textoHora);
      if (!horario) return errores.push(`Fila ${numero}: no se entiende la hora "${textoHora}".`);
      if (!nombre) return errores.push(`Fila ${numero}: falta el nombre.`);
      filas.push({ fila: numero, fecha: fechaActual, horario, nombre, preside: iPreside >= 0 ? valores[iPreside] || '' : '' });
    });
    return { filas, errores };
  };

  // Busca a la persona por su nombre completo (sin importar acentos ni mayúsculas) o por su usuario
  const buscarPorNombre = (nombre) => {
    const limpiar = (t) =>
      sinAcentos(t)
        .replace(/[^a-z0-9ñ]+/g, ' ')
        .trim();
    const buscado = limpiar(nombre);
    const exactos = maestros.filter((m) => limpiar(m.nombre_completo || '') === buscado || usuarioSeguro(m.nombre_usuario) === usuarioSeguro(nombre));
    if (exactos.length === 1) return { maestro: exactos[0] };
    if (exactos.length > 1) return { varios: exactos };
    // Si no es idéntico: todas las palabras del archivo deben estar en el nombre completo (ej. "Alejandro Fraga" → "Alejandro Fraga Jr")
    const palabras = buscado.split(' ').filter(Boolean);
    const parecidos = maestros.filter((m) => {
      const suyas = limpiar(m.nombre_completo || '').split(' ');
      return palabras.length > 0 && palabras.every((p) => suyas.includes(p));
    });
    if (parecidos.length === 1) return { maestro: parecidos[0] };
    if (parecidos.length > 1) return { varios: parecidos };
    return {};
  };

  // Se activa cuando el admin selecciona el archivo CSV
  const manejarArchivoCSV = (evento) => {
    const archivo = evento.target.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = async (e) => {
      setCambiosRol(null);
      try {
        // Excel guarda el CSV a veces en UTF-8 y a veces en el formato de Windows: se aceptan los dos (para que no se pierdan los acentos)
        let texto;
        try {
          texto = new TextDecoder('utf-8', { fatal: true }).decode(e.target.result);
        } catch (errorTexto) {
          texto = new TextDecoder('windows-1252').decode(e.target.result);
        }
        const { filas: leidas, errores } = parsearCSV(texto);
        const noEncontrados = new Set();
        const dudosos = {};
        const filas = [];
        // Busca a una persona; anota el problema si no se encuentra o se parece a varias
        const resolver = (nombre) => {
          const r = buscarPorNombre(nombre);
          if (r.maestro) return usuarioSeguro(r.maestro.nombre_usuario);
          if (r.varios) dudosos[nombre] = r.varios.map((m) => ponerMayusculas(m.nombre_completo || m.nombre_usuario));
          else noEncontrados.add(nombre);
          return null;
        };
        const hayPreside = leidas.some((f) => f.preside);
        leidas.forEach((f) => {
          // "Invitado" o "Invitado: Juan Pérez": hermano sin cuenta en la app (sin avisos ni confirmación)
          const invitado = f.nombre.match(/^invitad[oa]\b\s*[:\-–]?\s*(.*)$/i);
          const fila = { fecha: f.fecha, horario: f.horario, nombre_usuario: null };
          if (invitado) fila.invitado = invitado[1].trim() || 'Invitado';
          else {
            fila.nombre_usuario = resolver(f.nombre);
            if (!fila.nombre_usuario) return;
          }
          if (hayPreside) {
            fila.preside = f.preside ? resolver(f.preside) : null;
            if (f.preside && !fila.preside) return;
          }
          filas.push(fila);
        });
        const problemas = [];
        if (noEncontrados.size > 0) problemas.push(`Estos nombres no coinciden con nadie en la app: ${[...noEncontrados].join(', ')}.`);
        Object.entries(dudosos).forEach(([n, lista]) => problemas.push(`"${n}" se parece a varias personas: ${lista.join(', ')}. Escríbelo completo.`));
        if (errores.length > 0) problemas.push(errores.slice(0, 5).join('\n') + (errores.length > 5 ? `\n…y ${errores.length - 5} más.` : ''));
        if (problemas.length > 0 || filas.length === 0) {
          setPreviaRol([]);
          setAlerta({ visible: true, titulo: 'Revisa el archivo', mensaje: `${problemas.length > 0 ? problemas.join('\n\n') : 'No se encontraron fechas en el archivo.'}\n\nLos nombres deben coincidir con el nombre completo de cada persona en Administración → Usuarios. Corrige y vuelve a subirlo.`, onConfirmar: cerrarAlerta, isDark: isDark });
        } else {
          setPreviaRol(filas);
          setCambiosRol(await compararConRolActual(filas));
        }
      } catch (error) {
        setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo leer el archivo. Revisa que sea un CSV válido.', onConfirmar: cerrarAlerta, isDark: isDark });
      }
    };
    lector.readAsArrayBuffer(archivo);
  };

  // Si los meses del archivo ya tienen rol, calcula qué se agrega, qué se quita y a quién avisar
  const compararConRolActual = async (filas) => {
    const meses = [...new Set(filas.map((f) => f.fecha.slice(0, 7)))].sort();
    if (meses.length === 0) return null;
    const [anioFin, mesFin] = meses[meses.length - 1].split('-').map(Number);
    const actuales = (
      await traerTodo(() =>
        supabase
          .from('programa_servicios')
          .select('id, fecha, horario, nombre_usuario, usuario_original, invitado, preside')
          .gte('fecha', `${meses[0]}-01`)
          .lte('fecha', fechaISO(new Date(anioFin, mesFin, 0)))
          .order('id', { ascending: true }),
      )
    ).filter((r) => meses.includes(r.fecha.slice(0, 7)));
    if (actuales.length === 0) return null;
    const mesesConRol = new Set(actuales.map((r) => r.fecha.slice(0, 7)));
    const cambios = compararRol(actuales, filas, (r) => `${r.fecha}|${horaClave(r.horario)}|${titularDe(r) || 'invitado:' + sinAcentos(r.invitado || '')}`, 'preside' in filas[0] ? ['preside'] : []);
    const hoy = fechaISO(new Date());
    const afectados = [...cambios.agregar.filter((r) => r.fecha >= hoy && mesesConRol.has(r.fecha.slice(0, 7))).flatMap((r) => [r.nombre_usuario, r.preside]), ...cambios.quitar.filter((r) => r.fecha >= hoy).flatMap((r) => [r.nombre_usuario, r.usuario_original, r.preside]), ...cambios.actualizar.filter((u) => u.antes.fecha >= hoy).flatMap((u) => [u.antes.preside, u.despues.preside])];
    return { ...cambios, mesesConRol: [...mesesConRol], afectados: [...new Set(afectados.filter(Boolean).map((u) => u.toLowerCase()))] };
  };

  // Sube a Supabase el rol: si es nuevo lo guarda completo; si ya existía, solo aplica los cambios
  const confirmarCargaRol = async () => {
    setSubiendoRol(true);
    try {
      if (!cambiosRol) {
        const { data: subidas, error } = await supabase.from('programa_servicios').insert(previaRol).select('id');
        if (error) throw error;
        // Avisa a cada persona programada que ya está disponible su rol nuevo
        supabase.functions.invoke('recordatorios', { body: { accion: 'rol-nuevo', ids: (subidas || []).map((r) => r.id) } }).catch((e) => console.error('No se pudo avisar del rol nuevo:', e));
        setAlerta({ visible: true, titulo: '¡Éxito!', mensaje: `Se subieron ${previaRol.length} fechas correctamente.`, onConfirmar: cerrarAlerta, isDark: isDark });
      } else {
        await borrarPorIds(
          'programa_servicios',
          cambiosRol.quitar.map((r) => r.id),
        );
        // Fechas que se quedan igual pero cambió quién preside
        for (const u of cambiosRol.actualizar) {
          const { error } = await supabase.from('programa_servicios').update(u.cambios).eq('id', u.id);
          if (error) throw error;
        }
        if (cambiosRol.agregar.length > 0) {
          const { data: subidas, error } = await supabase.from('programa_servicios').insert(cambiosRol.agregar).select('id, fecha');
          if (error) throw error;
          // Las fechas de meses que no tenían rol cuentan como rol nuevo
          const deMesesNuevos = (subidas || []).filter((r) => !cambiosRol.mesesConRol.includes(r.fecha.slice(0, 7))).map((r) => r.id);
          if (deMesesNuevos.length > 0) supabase.functions.invoke('recordatorios', { body: { accion: 'rol-nuevo', ids: deMesesNuevos } }).catch((e) => console.error('No se pudo avisar del rol nuevo:', e));
        }
        avisarRolActualizado(cambiosRol.afectados, 'predicaciones', true);
        setAlerta({ visible: true, titulo: 'Rol actualizado', mensaje: `Se agregaron ${cambiosRol.agregar.length} y se quitaron ${cambiosRol.quitar.length} fechas${cambiosRol.actualizar.length ? `, y cambió quién preside en ${cambiosRol.actualizar.length}` : ''}. Se avisó a ${cambiosRol.afectados.length} persona(s).`, onConfirmar: cerrarAlerta, isDark: isDark });
      }
      setPreviaRol([]);
      setCambiosRol(null);
    } catch (error) {
      setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo subir el rol: ' + error.message, onConfirmar: cerrarAlerta, isDark: isDark });
    }
    setSubiendoRol(false);
  };

  // ---- Clases de niños: carga por CSV ----
  const parsearCSVClases = (texto) => {
    const lineas = texto
      .replace(/^\uFEFF/, '')
      .replace(/\r/g, '')
      .split('\n')
      .filter((l) => l.trim() !== '');
    if (lineas.length < 2) return [];
    const separador = (lineas[0].match(/;/g) || []).length > (lineas[0].match(/,/g) || []).length ? ';' : ',';
    const partir = (linea) => {
      const celdas = [];
      let actual = '';
      let entreComillas = false;
      for (const c of linea) {
        if (c === '"') entreComillas = !entreComillas;
        else if (c === separador && !entreComillas) {
          celdas.push(actual.trim());
          actual = '';
        } else actual += c;
      }
      celdas.push(actual.trim());
      return celdas;
    };
    const encabezados = partir(lineas[0]).map(normalizarEncabezado);
    return lineas.slice(1).map((linea) => {
      const valores = partir(linea);
      const fila = {};
      encabezados.forEach((h, i) => {
        fila[h] = valores[i] || '';
      });
      return fila;
    });
  };

  const prepararCargaClases = async (texto) => {
    const filasCSV = parsearCSVClases(texto);
    const errores = [];
    const avisos = [];
    const filas = [];
    if (filasCSV.length === 0) return { filas, errores: ['El archivo está vacío o no tiene el formato esperado.'], avisos, meses: [], personas: 0 };

    const porUsuario = {};
    maestros.forEach((m) => {
      porUsuario[normalizarUsuario(m.nombre_usuario)] = m;
    });
    const buscarMaestro = (t) => porUsuario[normalizarUsuario(t)];
    const gruposPorPersonaMes = {};

    filasCSV.forEach((fila, idx) => {
      const numero = idx + 2;
      // Excel a veces guarda filas en blanco (solo comas) al final: se ignoran
      if (!Object.values(fila).some((v) => (v || '').trim())) return;
      const fechaMes = parsearMesAnio(fila.mes);
      if (!fechaMes) {
        errores.push(`Fila ${numero}: el mes "${fila.mes || ''}" no se entiende (usa por ejemplo "Octubre 2026").`);
        return;
      }
      const mesAnio = `${NOMBRES_MESES[fechaMes.getMonth()]} ${fechaMes.getFullYear()}`;
      const domingos = domingosDelMes(fechaMes.getFullYear(), fechaMes.getMonth());
      let coordinador = null;
      if (fila.coordinador) {
        const c = buscarMaestro(fila.coordinador);
        if (!c) errores.push(`Fila ${numero}: el coordinador "${fila.coordinador}" no existe como usuario.`);
        else coordinador = c.nombre_usuario;
      }
      GRUPOS_CLASES.forEach((g) => {
        (fila[g.columna] || (g.alias ? fila[g.alias] : '') || '')
          .split(/[\/;|]/)
          .map((n) => n.trim())
          .filter(Boolean)
          .forEach((nombre) => {
            const m = buscarMaestro(nombre);
            if (!m) {
              errores.push(`Fila ${numero}: "${nombre}" (${g.grupo}) no existe como usuario.`);
              return;
            }
            if (!m.elegible_clases_ninos) avisos.push(`${m.nombre_usuario} no está marcado como elegible para Clases de niños.`);
            const clave = `${mesAnio}|${m.nombre_usuario}`;
            (gruposPorPersonaMes[clave] = gruposPorPersonaMes[clave] || []).push(g.grupo);
            domingos.forEach((d) => filas.push({ fecha: d, grupo: g.grupo, horario: g.horario, nombre_usuario: m.nombre_usuario, coordinador, equipo: fila.equipo || null, mes_anio: mesAnio }));
          });
      });
    });

    Object.entries(gruposPorPersonaMes).forEach(([clave, grupos]) => {
      if (grupos.length > 1) avisos.push(`${clave.split('|')[1]} aparece en ${grupos.length} grupos en ${clave.split('|')[0]}: ${grupos.join(', ')}.`);
    });
    if (filas.length === 0 && errores.length === 0) errores.push('No se encontró ninguna persona asignada en el archivo.');

    const meses = [...new Set(filas.map((f) => f.mes_anio))];
    // Si algún mes ya tiene rol, no se borra nada: se compara y solo se aplican los cambios
    let cambios = null;
    if (meses.length > 0 && errores.length === 0) {
      const actuales = await traerTodo(() => supabase.from('clases_asignadas').select('id, fecha, grupo, horario, nombre_usuario, usuario_original, coordinador, equipo, mes_anio').in('mes_anio', meses).order('id', { ascending: true }));
      if (actuales.length > 0) {
        const mesesConRol = [...new Set(actuales.map((r) => r.mes_anio))];
        const c = compararRol(actuales, filas, (r) => `${r.fecha}|${r.grupo}|${titularDe(r)}`, ['coordinador', 'equipo']);
        const hoy = fechaISO(new Date());
        const afectados = [...c.agregar.filter((r) => r.fecha >= hoy && mesesConRol.includes(r.mes_anio)).map((r) => r.nombre_usuario), ...c.quitar.filter((r) => r.fecha >= hoy).flatMap((r) => [r.nombre_usuario, r.usuario_original]), ...c.actualizar.filter((u) => u.antes.fecha >= hoy && 'coordinador' in u.cambios).flatMap((u) => [u.antes.coordinador, u.despues.coordinador])];
        cambios = { ...c, mesesConRol, afectados: [...new Set(afectados.filter(Boolean).map((u) => u.toLowerCase()))] };
      }
    }
    return { filas, errores: [...new Set(errores)], avisos: [...new Set(avisos)], meses, personas: new Set(filas.map((f) => f.nombre_usuario)).size, cambios };
  };

  const manejarArchivoClases = (evento) => {
    const archivo = evento.target.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = async (e) => {
      try {
        setPreviaClases(await prepararCargaClases(e.target.result));
      } catch (error) {
        setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo leer el archivo. Revisa que sea un CSV válido.', onConfirmar: cerrarAlerta, isDark: isDark });
      }
    };
    lector.readAsText(archivo);
  };

  const confirmarCargaClases = async () => {
    if (!previaClases || previaClases.errores.length > 0 || previaClases.filas.length === 0) return;
    setSubiendoClases(true);
    const c = previaClases.cambios;
    try {
      if (!c) {
        const { error } = await supabase.from('clases_asignadas').insert(previaClases.filas);
        if (error) throw error;
        setAlerta({ visible: true, titulo: '¡Éxito!', mensaje: `Se guardaron ${previaClases.filas.length} clases de ${previaClases.personas} maestros.`, onConfirmar: cerrarAlerta, isDark: isDark });
      } else {
        await borrarPorIds(
          'clases_asignadas',
          c.quitar.map((r) => r.id),
        );
        // Los cambios iguales (por ejemplo, el nuevo coordinador de un mes) se guardan juntos
        const porCambio = {};
        c.actualizar.forEach((u) => {
          const k = JSON.stringify(u.cambios);
          (porCambio[k] = porCambio[k] || []).push(u.id);
        });
        for (const [k, ids] of Object.entries(porCambio)) {
          for (let i = 0; i < ids.length; i += 200) {
            const { error } = await supabase
              .from('clases_asignadas')
              .update(JSON.parse(k))
              .in('id', ids.slice(i, i + 200));
            if (error) throw error;
          }
        }
        if (c.agregar.length > 0) {
          const { error } = await supabase.from('clases_asignadas').insert(c.agregar);
          if (error) throw error;
        }
        avisarRolActualizado(c.afectados, 'clases', true);
        setAlerta({ visible: true, titulo: 'Rol actualizado', mensaje: `Se agregaron ${c.agregar.length}, se quitaron ${c.quitar.length} y se actualizaron ${c.actualizar.length} clases. Se avisó a ${c.afectados.length} persona(s).`, onConfirmar: cerrarAlerta, isDark: isDark });
      }
      setPreviaClases(null);
    } catch (error) {
      setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudieron subir las clases: ' + error.message, onConfirmar: cerrarAlerta, isDark: isDark });
    }
    setSubiendoClases(false);
  };

  const descargarAsistenciaCSV = async () => {
    let desde = null;
    let hasta = null;
    if (mesAsistencia.trim()) {
      const fechaMes = parsearMesAnio(mesAsistencia);
      if (!fechaMes) {
        return setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'Escribe el mes así: "Enero 2027", o déjalo vacío para descargar todo.', onConfirmar: cerrarAlerta, isDark: isDark });
      }
      desde = fechaISO(fechaMes);
      hasta = fechaISO(new Date(fechaMes.getFullYear(), fechaMes.getMonth() + 1, 0));
    }
    setDescargandoAsistencia(true);
    const filas = [];
    for (let inicio = 0; ; inicio += 1000) {
      let consulta = supabase.from('asistencia_clases').select('fecha, grupo, registrado_por, ninos(nombre_completo)').order('fecha', { ascending: true }).order('grupo', { ascending: true }).order('id', { ascending: true });
      if (grupoAsistencia !== 'Todos') consulta = consulta.eq('grupo', grupoAsistencia);
      if (desde) consulta = consulta.gte('fecha', desde).lte('fecha', hasta);
      const { data, error } = await consulta.range(inicio, inicio + 999);
      if (error) {
        setDescargandoAsistencia(false);
        return setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo descargar: ' + error.message, onConfirmar: cerrarAlerta, isDark: isDark });
      }
      filas.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    setDescargandoAsistencia(false);
    if (filas.length === 0) {
      return setAlerta({ visible: true, titulo: 'Sin datos', mensaje: 'No hay asistencia registrada con ese filtro.', onConfirmar: cerrarAlerta, isDark: isDark });
    }
    const escapar = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = ['fecha,grupo,niño,registrado_por', ...filas.map((f) => [f.fecha, f.grupo, f.ninos ? f.ninos.nombre_completo : '', f.registrado_por].map(escapar).join(','))].join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `asistencia_${grupoAsistencia.replace(/\s+/g, '-').toLowerCase()}_${fechaISO(new Date())}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  };

  async function buscarRol() {
    const mesNum = parseInt(mesBuscarRol);
    const anioNum = parseInt(anioBuscarRol);
    if (!mesNum || mesNum < 1 || mesNum > 12 || !anioNum) {
      return setAlerta({ visible: true, titulo: 'Aviso', mensaje: 'Escribe un mes (1-12) y un año válidos.', onConfirmar: cerrarAlerta, isDark: isDark });
    }
    setBuscandoRol(true);
    const desde = `${anioNum}-${String(mesNum).padStart(2, '0')}-01`;
    const ultimoDia = new Date(anioNum, mesNum, 0).getDate();
    const hasta = `${anioNum}-${String(mesNum).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
    const { data, error } = await supabase.from('programa_servicios').select('*').gte('fecha', desde).lte('fecha', hasta).order('fecha', { ascending: true });
    setBuscandoRol(false);
    if (error) {
      return setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo buscar: ' + error.message, onConfirmar: cerrarAlerta, isDark: isDark });
    }
    setResultadosRol(data || []);
    setSeleccionadosRol([]);
  }

  function toggleSeleccionRol(id) {
    setSeleccionadosRol((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function seleccionarTodoRol() {
    setSeleccionadosRol(seleccionadosRol.length === resultadosRol.length ? [] : resultadosRol.map((r) => r.id));
  }

  function confirmarEliminarSeleccionadosRol() {
    if (seleccionadosRol.length === 0) return;
    setAlerta({
      visible: true,
      titulo: 'Eliminar fechas',
      mensaje: `¿Eliminar ${seleccionadosRol.length} fecha(s) del rol? Esta acción no se puede deshacer.`,
      textoConfirmar: 'Eliminar',
      onCancelar: cerrarAlerta,
      isDark: isDark,
      themeColor: '#C97A7A',
      onConfirmar: async () => {
        cerrarAlerta();
        setEliminandoRol(true);
        const { data, error } = await supabase.from('programa_servicios').delete().in('id', seleccionadosRol).select('id');
        setEliminandoRol(false);
        if (error) {
          setTimeout(() => setAlerta({ visible: true, titulo: 'Error', mensaje: 'No se pudo eliminar: ' + error.message, onConfirmar: cerrarAlerta, isDark: isDark }), 500);
          return;
        }
        const idsBorrados = (data || []).map((r) => r.id);
        const hoyBorrado = fechaISO(new Date());
        avisarRolActualizado(
          resultadosRol.filter((r) => idsBorrados.includes(r.id) && r.fecha >= hoyBorrado).flatMap((r) => [r.nombre_usuario, r.usuario_original]),
          'predicaciones',
        );
        setResultadosRol((prev) => prev.filter((r) => !idsBorrados.includes(r.id)));
        setSeleccionadosRol([]);
        if (idsBorrados.length < seleccionadosRol.length) {
          setTimeout(() => setAlerta({ visible: true, titulo: 'No se borraron todas', mensaje: `Se eliminaron ${idsBorrados.length} de ${seleccionadosRol.length}. Las demás probablemente están bloqueadas por una regla de seguridad (RLS) en Supabase — parece limitarse a fechas pasadas.`, onConfirmar: cerrarAlerta, isDark: isDark }), 500);
        }
      },
    });
  }

  const maestrosPorEquipo = maestros.reduce((acc, maestro) => {
    let equipo = maestro.equipo || 'Sin equipo';
    if (maestro.rol === 'administrador') equipo = 'Administradores';
    if (!acc[equipo]) acc[equipo] = [];
    acc[equipo].push(maestro);
    return acc;
  }, {});

  const listaEquipos = Object.keys(maestrosPorEquipo)
    .filter((e) => e === 'Administradores')
    .sort((a, b) => {
      if (a === 'Administradores') return -1;
      if (b === 'Administradores') return 1;
            return a.localeCompare(b);
    });
  const encargados = maestros.filter((m) => (m.encargado || []).length > 0);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, width: '100%', maxWidth: !seccion && columnasAdmin >= 2 ? 1100 : 850, alignSelf: 'center', paddingBottom: 30 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 15, justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={volverAdmin} style={{ padding: 8, marginLeft: -8 }}>
              <Feather name="arrow-left" size={22} color={colors.textSub} />
            </TouchableOpacity>
            <View style={{ marginLeft: 4, flex: 1 }}>
              <Text style={[styles.title, { color: colors.textMain }]}>{seccion ? SECCIONES_ADMIN[seccion].titulo : 'Administración'}</Text>
              {seccion ? <Text style={[styles.subtitle, { color: colors.textSub }]}>{SECCIONES_ADMIN[seccion].subtitulo}</Text> : null}
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>

        {!seccion && (
          <View style={[styles.gruposContainer, columnasAdmin >= 2 && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }]}>
                        {seccionesPermitidas.map((clave, i, todas) => (
              <TarjetaMenu key={clave} icono={SECCIONES_ADMIN[clave].icono} titulo={SECCIONES_ADMIN[clave].titulo} subtitulo={SECCIONES_ADMIN[clave].subtitulo} categoria={SECCIONES_ADMIN[clave].categoria} isDark={isDark} columnas={columnasAdmin} esUltima={i === todas.length - 1} total={todas.length} onPress={() => navigation.push('Admin', { seccion: clave })} />
            ))}
          </View>
        )}

        {seccion === 'usuarios' && (
          <>
            <OpcionAdmin {...opc('alta')} icono="user-plus" titulo="Dar de alta a un usuario" subtitulo="Crea su usuario y PIN">
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textSub }]}>Nombre y Apellido</Text>
                <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholder="Ej. Juan Pérez" placeholderTextColor={colors.textSub} value={nombreCompleto} onChangeText={procesarNombre} />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textSub }]}>Número Celular</Text>
                <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholder="Ej. 8123456789" placeholderTextColor={colors.textSub} value={telefono} onChangeText={setTelefono} keyboardType="numeric" />
              </View>

                            <View style={styles.formGroup}>
                <OpcionesAcceso
                  isDark={isDark}
                  esAdmin={esAdmin}
                  onEsAdmin={setEsAdmin}
                  encargado={encargadoAlta}
                  onEncargado={setEncargadoAlta}
                  elegibles={[
                    ['Elegible: Clases de niños', 'Clases de niños', elegibleClases, setElegibleClases],
                    ['Elegible: Predicaciones y Clases', 'Predicaciones', elegiblePredicaciones, setElegiblePredicaciones],
                    ['Elegible: Clases en el anexo', 'Anexo', elegibleAnexo, setElegibleAnexo],
                    ['Cena del Señor: presidir', 'Cena', elegiblePresidir, setElegiblePresidir],
                    ['Cena del Señor: servir la mesa', 'Cena', elegibleMesa, setElegibleMesa],
                  ]}
                />
              </View>

              {usuarioGenerado !== '' && (
                <View style={[styles.autoGenBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>Accesos que se crearán:</Text>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSub, marginBottom: 6 }}>Usuario</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <TextInput style={[styles.autoGenInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, minWidth: 0 }]} value={usuarioGenerado} onChangeText={(t) => setUsuarioGenerado(usuarioSeguro(t))} />
                    <View style={{ width: 38 }} />
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSub, marginBottom: 6 }}>PIN (4 dígitos)</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TextInput style={[styles.autoGenInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, minWidth: 0 }]} value={pinGenerado} onChangeText={setPinGenerado} keyboardType="numeric" maxLength={4} />
                    <TouchableOpacity onPress={generarNuevoPin} accessibilityLabel="Otro PIN" style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                      <Feather name="refresh-cw" size={18} color={colors.textSub} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TouchableOpacity style={styles.primaryButton} onPress={registrarMaestro}>
                {guardando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Guardar</Text>}
              </TouchableOpacity>
            </OpcionAdmin>
            <OpcionAdmin {...opc('buscarUsuarios')} icono="search" titulo="Buscar usuarios" subtitulo="Editar, compartir accesos y ver administradores y encargados">
              <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 15 }]} placeholder="Buscar usuario por nombre..." placeholderTextColor={colors.textSub} value={busquedaUsuario} onChangeText={setBusquedaUsuario} />

              {busquedaUsuario.trim() === '' && (
                <TouchableOpacity style={[styles.equipoFolder, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, marginBottom: 15 }]} onPress={() => navigation.navigate('TodosUsuarios')}>
                  <Feather name="users" size={24} color={colors.textSub} />
                  <View style={{ marginLeft: 15, flex: 1 }}>
                    <Text style={[styles.equipoFolderTitle, { color: colors.textMain }]}>Todos los usuarios</Text>
                    <Text style={[styles.equipoFolderSub, { color: colors.textSub }]}>{maestros.length} en total</Text>
                  </View>
                  <Feather name="chevron-right" size={20} color={colors.textSub} />
                </TouchableOpacity>
              )}

              {busquedaUsuario.trim() !== '' ? (
                <View>
                  {maestros
                    .filter((m) => sinAcentos(`${m.nombre_usuario} ${m.nombre_completo || ''}`).includes(sinAcentos(busquedaUsuario.trim())))
                    .map((maestro) => (
                      <FilaUsuarioAdmin key={maestro.id} maestro={maestro} isDark={isDark} onAbrir={() => navigation.navigate('DetalleUsuario', { maestro })} onCompartir={() => compartirWhatsApp(maestro.nombre_usuario, maestro.pin_acceso, maestro.equipo, maestro.telefono)} onCopiar={() => copiarInfo(maestro.nombre_usuario, maestro.pin_acceso, maestro.equipo)} onEditar={() => setMaestroEditando(maestro)} onEliminar={() => confirmarEliminacion(maestro)} />
                    ))}
                  <TouchableOpacity style={[styles.equipoFolder, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, marginTop: 5, marginBottom: 15 }]} onPress={() => navigation.navigate('TodosUsuarios')}>
                    <Feather name="users" size={24} color={colors.textSub} />
                    <View style={{ marginLeft: 15, flex: 1 }}>
                      <Text style={[styles.equipoFolderTitle, { color: colors.textMain }]}>Todos los usuarios</Text>
                      <Text style={[styles.equipoFolderSub, { color: colors.textSub }]}>{maestros.length} en total</Text>
                    </View>
                    <Feather name="chevron-right" size={20} color={colors.textSub} />
                  </TouchableOpacity>
                </View>
              ) : !equipoSeleccionadoAdmin ? (
                <View>
                  <Text style={[styles.topicSubtitle, { color: colors.textSub, marginBottom: 15 }]}>Toca una tarjeta para ver a los administradores o a los encargados.</Text>
                  {listaEquipos.map((equipo, index) => (
                    <TouchableOpacity key={index} style={[styles.equipoFolder, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setEquipoSeleccionadoAdmin(equipo)}>
                      {equipo === 'Administradores' ? <Feather name="shield" size={24} color={colors.textSub} /> : <IconoGrupoGrande size={24} color={colors.textSub} />}
                      <View style={{ marginLeft: 15, flex: 1 }}>
                        <Text style={[styles.equipoFolderTitle, { color: colors.textMain }]}>{equipo}</Text>
                        <Text style={[styles.equipoFolderSub, { color: colors.textSub }]}>{maestrosPorEquipo[equipo].length} miembro(s)</Text>
                      </View>
                                            <Feather name="chevron-right" size={20} color={colors.textSub} />
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity style={[styles.equipoFolder, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setEquipoSeleccionadoAdmin('Encargados')}>
                    <Feather name="user-check" size={24} color={colors.textSub} />
                    <View style={{ marginLeft: 15, flex: 1 }}>
                      <Text style={[styles.equipoFolderTitle, { color: colors.textMain }]}>Encargados</Text>
                      <Text style={[styles.equipoFolderSub, { color: colors.textSub }]}>{encargados.length} miembro(s)</Text>
                    </View>
                    <Feather name="chevron-right" size={20} color={colors.textSub} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  <TouchableOpacity style={styles.backToEquiposBtn} onPress={() => setEquipoSeleccionadoAdmin(null)}>
                    <Feather name="arrow-left" size={18} color={colors.textSub} />
                    <Text style={[styles.backToEquiposText, { color: colors.textSub }]}>Volver</Text>
                  </TouchableOpacity>
                  <Text style={[styles.topicTitle, { color: '#EFBC68', marginTop: 10 }]}>{equipoSeleccionadoAdmin}</Text>
                                    {equipoSeleccionadoAdmin === 'Encargados' ? (
                    encargados.length === 0 ? (
                      <Text style={[styles.topicSubtitle, { color: colors.textSub, marginTop: 10 }]}>Todavía no hay encargados. Para nombrar uno, abre su ficha y toca «Editar».</Text>
                    ) : (
                      AREAS_ENCARGADO.map((a) => {
                        const lista = encargados.filter((m) => m.encargado.includes(a.clave));
                        if (lista.length === 0) return null;
                        const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][a.categoria];
                        return (
                          <View key={a.clave} style={{ marginTop: 14 }}>
                            <View style={{ alignSelf: 'flex-start', backgroundColor: p.fondo, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 }}>
                              <Text style={{ fontSize: 12.5, fontWeight: '800', color: p.texto }}>{a.texto}</Text>
                            </View>
                            {lista.map((maestro) => (
                              <FilaUsuarioAdmin key={maestro.id} maestro={maestro} isDark={isDark} onAbrir={() => navigation.navigate('DetalleUsuario', { maestro })} onCompartir={() => compartirWhatsApp(maestro.nombre_usuario, maestro.pin_acceso, maestro.equipo, maestro.telefono)} onCopiar={() => copiarInfo(maestro.nombre_usuario, maestro.pin_acceso, maestro.equipo)} onEditar={() => setMaestroEditando(maestro)} onEliminar={() => confirmarEliminacion(maestro)} />
                            ))}
                          </View>
                        );
                      })
                    )
                  ) : (
                    (maestrosPorEquipo[equipoSeleccionadoAdmin] || []).map((maestro) => (
                      <FilaUsuarioAdmin key={maestro.id} maestro={maestro} isDark={isDark} onAbrir={() => navigation.navigate('DetalleUsuario', { maestro })} onCompartir={() => compartirWhatsApp(maestro.nombre_usuario, maestro.pin_acceso, maestro.equipo, maestro.telefono)} onCopiar={() => copiarInfo(maestro.nombre_usuario, maestro.pin_acceso, maestro.equipo)} onEditar={() => setMaestroEditando(maestro)} onEliminar={() => confirmarEliminacion(maestro)} />
                    ))
                  )}
                </View>
              )}
            </OpcionAdmin>
          </>
        )}

        {seccion === 'predicaciones' && (
          <>
            <OpcionAdmin {...opc('subirRol')} icono="upload" titulo="Subir o actualizar rol" subtitulo="Archivo CSV con las fechas del periodo">
              <Text style={[styles.topicSubtitle, { color: colors.textSub, marginBottom: 15 }]}>Sube el archivo CSV con las columnas Día, Fecha, Hora, Nombre y Preside (la fecha solo en la primera fila de cada día; los nombres iguales al nombre completo de cada persona; para un hermano sin cuenta escribe «Invitado» o «Invitado: su nombre»). Si esos meses ya tienen rol, no se borra nada: solo se aplican los cambios y se avisa a quienes les cambió algo.</Text>

              {Platform.OS === 'web' && <SelectorArchivo isDark={isDark} onArchivo={manejarArchivoCSV} etiqueta="Elegir CSV del Rol" />}

              {previaRol.length > 0 && cambiosRol && (
                <View style={[styles.autoGenBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>Actualización del rol</Text>
                  {cambiosRol.agregar.length + cambiosRol.quitar.length + cambiosRol.actualizar.length === 0 ? (
                    <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 4 }}>El archivo es igual al rol que ya está cargado. No hay nada que actualizar.</Text>
                  ) : (
                    <>
                      <Text style={{ color: colors.textMain, fontSize: 13, marginTop: 4 }}>
                        Se agregan {cambiosRol.agregar.length} y se quitan {cambiosRol.quitar.length} fechas{cambiosRol.actualizar.length ? `; en ${cambiosRol.actualizar.length} cambia quién preside` : ''}. Las demás se quedan igual (con su confirmación).
                      </Text>
                      {cambiosRol.quitar.slice(0, 6).map((r) => (
                        <Text key={'q' + r.id} style={{ color: '#C97A7A', fontSize: 12, marginTop: 4 }}>
                          – {r.fecha} • {r.horario} • {nombreEnRol(r)}
                        </Text>
                      ))}
                      {cambiosRol.agregar.slice(0, 6).map((r, i) => (
                        <Text key={'a' + i} style={{ color: '#6FA884', fontSize: 12, marginTop: 4 }}>
                          + {r.fecha} • {r.horario} • {nombreEnRol(r)}
                        </Text>
                      ))}
                      <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 8 }}>{cambiosRol.afectados.length > 0 ? `Se avisará a ${cambiosRol.afectados.length} persona(s): ${cambiosRol.afectados.slice(0, 8).join(', ')}${cambiosRol.afectados.length > 8 ? '…' : ''}` : 'Los cambios son de fechas que ya pasaron: no se avisará a nadie.'}</Text>
                      <TouchableOpacity style={[styles.primaryButton, { marginTop: 15 }]} onPress={confirmarCargaRol}>
                        {subiendoRol ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Aplicar cambios</Text>}
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}
              {previaRol.length > 0 && !cambiosRol && (
                <View style={[styles.autoGenBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>Se van a subir {previaRol.length} fechas:</Text>
                  {previaRol.slice(0, 5).map((fila, index) => (
                    <Text key={index} style={{ color: colors.textSub, fontSize: 12, marginTop: 4 }}>
                      {fila.fecha} • {fila.horario} • {calcularTipo(fila.fecha, fila.horario)} • {nombreEnRol(fila)}
                      {fila.preside ? ` • Preside: ${fila.preside}` : ''}
                    </Text>
                  ))}
                  {previaRol.length > 5 && <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 4 }}>...y {previaRol.length - 5} más</Text>}
                  <TouchableOpacity style={[styles.primaryButton, { marginTop: 15 }]} onPress={confirmarCargaRol}>
                    {subiendoRol ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Confirmar y subir</Text>}
                  </TouchableOpacity>
                </View>
              )}
            </OpcionAdmin>
            <OpcionAdmin {...opc('borrarRol')} icono="search" titulo="Buscar y borrar fechas" subtitulo="Para quitar fechas sueltas (se avisa a quien la tenía)">
              <Text style={[styles.topicSubtitle, { color: colors.textSub, marginBottom: 15 }]}>Para quitar fechas sueltas. Si quieres corregir todo un rol, mejor vuelve a subir el archivo en «Subir o actualizar rol».</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput style={[styles.input, { flex: 1, minWidth: 0, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholder="Mes (1-12)" placeholderTextColor={colors.textSub} value={mesBuscarRol} onChangeText={(t) => setMesBuscarRol(t.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={2} />
                <TextInput style={[styles.input, { flex: 1, minWidth: 0, backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholder="Año (ej. 2026)" placeholderTextColor={colors.textSub} value={anioBuscarRol} onChangeText={(t) => setAnioBuscarRol(t.replace(/[^0-9]/g, ''))} keyboardType="numeric" maxLength={4} />
              </View>
              <TouchableOpacity style={[styles.primaryButton, { marginTop: 12 }]} onPress={buscarRol}>
                {buscandoRol ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Buscar</Text>}
              </TouchableOpacity>

              {resultadosRol.length > 0 && (
                <View style={[styles.autoGenBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, marginTop: 15 }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>{resultadosRol.length} fecha(s) encontradas</Text>
                    <TouchableOpacity onPress={seleccionarTodoRol}>
                      <Text style={{ color: '#7EA0D8', fontSize: 12, fontWeight: '600' }}>{seleccionadosRol.length === resultadosRol.length ? 'Quitar selección' : 'Seleccionar todo'}</Text>
                    </TouchableOpacity>
                  </View>
                  {resultadosRol.map((item) => (
                    <TouchableOpacity key={item.id} onPress={() => toggleSeleccionRol(item.id)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.cardBorder }}>
                      <Feather name={seleccionadosRol.includes(item.id) ? 'check-square' : 'square'} size={18} color={seleccionadosRol.includes(item.id) ? '#7EA0D8' : colors.textSub} />
                      <Text style={{ color: colors.textMain, fontSize: 13, marginLeft: 10, flex: 1 }}>
                        {item.fecha} • {item.horario} • {nombreEnRol(item)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity style={[styles.primaryButton, { marginTop: 15, backgroundColor: '#C97A7A' }]} onPress={confirmarEliminarSeleccionadosRol} disabled={seleccionadosRol.length === 0}>
                    {eliminandoRol ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Eliminar seleccionados ({seleccionadosRol.length})</Text>}
                  </TouchableOpacity>
                </View>
              )}
            </OpcionAdmin>
            <OpcionAdmin {...opc('resumenPredicaciones')} icono="bar-chart-2" titulo="Resumen de predicaciones" subtitulo="Fechas por hermano, confirmaciones y apoyos" onPress={() => navigation.navigate('ResumenPredicaciones')} />
            <OpcionAdmin {...opc('resumenCena')} icono="bar-chart-2" titulo="Resumen de la Cena del Señor" subtitulo="Participación y respuestas a las invitaciones" onPress={() => navigation.navigate('ResumenCena')} />
          </>
        )}

                {seccion === 'anexo' && (
          <>
            <OpcionAdmin {...opc('subirAnexo')} icono="upload" titulo="Subir o actualizar rol del anexo" subtitulo="Archivo CSV de Pesquería y San Nicolás">
              <SubirRolAnexo isDark={isDark} />
            </OpcionAdmin>
            <OpcionAdmin {...opc('resumenAnexo')} icono="bar-chart-2" titulo="Resumen del anexo" subtitulo="Clases por hermano, lugar y mes, con descarga en Excel" onPress={() => navigation.navigate('ResumenAnexo')} />
          </>
        )}

                {seccion === 'bautismos' && (
          <>
            <OpcionAdmin {...opc('registroBautismos')} icono="olas" titulo="Registrar bautismos" subtitulo="Nombre completo, fecha y quién lo bautizó">
              <RegistroBautismos isDark={isDark} />
            </OpcionAdmin>
            <OpcionAdmin {...opc('resumenBautismos')} icono="bar-chart-2" titulo="Resumen de bautismos" subtitulo="Por mes y por año, con descarga en Excel" onPress={() => navigation.navigate('ResumenBautismos')} />
          </>
        )}

                {seccion === 'respaldo' && (
          <OpcionAdmin {...opc('respaldo')} icono="download" titulo="Respaldo completo" subtitulo="Un Excel con toda la información de la app">
            <RespaldoAdmin isDark={isDark} />
          </OpcionAdmin>
        )}

                {seccion === 'jovenes' && (
          <>
            <OpcionAdmin {...opc('resumenJovenes')} icono="bar-chart-2" titulo="Resumen de asistencia" subtitulo="Jóvenes y visitas por domingo, con descarga en Excel" onPress={() => navigation.navigate('ResumenJovenes')} />
            <OpcionAdmin {...opc('jovenes')} icono="edit-3" titulo="Jóvenes" subtitulo="Corregir nombres, marcar visitas, juntar repetidos o borrar">
              <ListaJovenesAdmin isDark={isDark} />
            </OpcionAdmin>
          </>
        )}

                {seccion === 'peticiones' && (
          <OpcionAdmin {...opc('resumenPeticiones')} icono="bar-chart-2" titulo="Resumen de peticiones" subtitulo="Recibidas, aprobadas y oradas, con descarga en Excel" onPress={() => navigation.navigate('ResumenPeticiones')} />
        )}

        {seccion === 'clases' && (
          <>
                        {esAdminGeneral && (
              <OpcionAdmin {...opc('contenidoClases')} icono="file-text" titulo="Subir contenido de clases" subtitulo="Word con la clase y PDF de actividad e ilustraciones">
                <SubirContenidoClases isDark={isDark} />
              </OpcionAdmin>
            )}
            <OpcionAdmin {...opc('subirClases')} icono="upload" titulo="Subir o actualizar rol de clases" subtitulo="Archivo CSV con equipos, coordinadores y grupos">
              <Text style={[styles.topicSubtitle, { color: colors.textSub, marginBottom: 15 }]}>Sube el CSV con equipo, mes, coordinador y grupos. Se crea una clase por cada domingo del mes. Si esos meses ya tienen rol, no se borra nada: solo se aplican los cambios y se avisa a quienes les cambió algo.</Text>

              {Platform.OS === 'web' && <SelectorArchivo isDark={isDark} onArchivo={manejarArchivoClases} etiqueta="Elegir CSV de clases" />}

              {previaClases && (
                <View style={[styles.autoGenBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
                  {previaClases.errores.length > 0 ? (
                    <>
                      <Text style={[styles.autoGenTitle, { color: '#C97A7A' }]}>Corrige esto antes de subir:</Text>
                      {previaClases.errores.map((t, i) => (
                        <Text key={i} style={{ color: '#C97A7A', fontSize: 12, marginTop: 4 }}>
                          • {t}
                        </Text>
                      ))}
                    </>
                  ) : previaClases.cambios ? (
                    <>
                      <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>Actualización del rol de {previaClases.cambios.mesesConRol.join(', ')}</Text>
                      {previaClases.cambios.agregar.length + previaClases.cambios.quitar.length + previaClases.cambios.actualizar.length === 0 ? (
                        <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 4 }}>El archivo es igual al rol que ya está cargado. No hay nada que actualizar.</Text>
                      ) : (
                        <>
                          <Text style={{ color: colors.textMain, fontSize: 13, marginTop: 4 }}>
                            Se agregan {previaClases.cambios.agregar.length} y se quitan {previaClases.cambios.quitar.length} clases. Lo demás se queda igual (incluso quién cubre a quién).
                          </Text>
                          {previaClases.cambios.quitar.slice(0, 6).map((r) => (
                            <Text key={'q' + r.id} style={{ color: '#C97A7A', fontSize: 12, marginTop: 4 }}>
                              – {r.fecha} • {r.grupo} • {r.nombre_usuario}
                            </Text>
                          ))}
                          {previaClases.cambios.agregar.slice(0, 6).map((r, i) => (
                            <Text key={'a' + i} style={{ color: '#6FA884', fontSize: 12, marginTop: 4 }}>
                              + {r.fecha} • {r.grupo} • {r.nombre_usuario}
                            </Text>
                          ))}
                          {[...new Map(previaClases.cambios.actualizar.filter((u) => 'coordinador' in u.cambios).map((u) => [u.antes.mes_anio, u])).values()].map((u) => (
                            <Text key={'u' + u.id} style={{ color: '#C9A227', fontSize: 12, marginTop: 4 }}>
                              ~ {u.antes.mes_anio}: nuevo coordinador {u.despues.coordinador || '—'} (antes {u.antes.coordinador || '—'})
                            </Text>
                          ))}
                          <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 8 }}>{previaClases.cambios.afectados.length > 0 ? `Se avisará a ${previaClases.cambios.afectados.length} persona(s): ${previaClases.cambios.afectados.slice(0, 8).join(', ')}${previaClases.cambios.afectados.length > 8 ? '…' : ''}` : 'Los cambios son de fechas que ya pasaron: no se avisará a nadie.'}</Text>
                        </>
                      )}
                    </>
                  ) : (
                    <Text style={[styles.autoGenTitle, { color: colors.textSub }]}>
                      Se van a crear {previaClases.filas.length} clases para {previaClases.personas} maestros en {previaClases.meses.join(', ')}:
                    </Text>
                  )}
                  {previaClases.avisos.length > 0 && (
                    <>
                      <Text style={[styles.autoGenTitle, { color: '#C9A227', marginTop: 10 }]}>Avisos (no impiden subir):</Text>
                      {previaClases.avisos.map((t, i) => (
                        <Text key={i} style={{ color: '#C9A227', fontSize: 12, marginTop: 4 }}>
                          • {t}
                        </Text>
                      ))}
                    </>
                  )}
                  {previaClases.errores.length === 0 &&
                    !previaClases.cambios &&
                    previaClases.filas.slice(0, 5).map((f, i) => (
                      <Text key={i} style={{ color: colors.textSub, fontSize: 12, marginTop: 4 }}>
                        {f.fecha} • {f.grupo} • {f.nombre_usuario}
                      </Text>
                    ))}
                  {previaClases.errores.length === 0 && !previaClases.cambios && previaClases.filas.length > 5 && <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 4 }}>...y {previaClases.filas.length - 5} más</Text>}
                  {previaClases.errores.length === 0 && (!previaClases.cambios || previaClases.cambios.agregar.length + previaClases.cambios.quitar.length + previaClases.cambios.actualizar.length > 0) && (
                    <TouchableOpacity style={[styles.primaryButton, { marginTop: 15 }]} onPress={confirmarCargaClases}>
                      {subiendoClases ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{previaClases.cambios ? 'Aplicar cambios' : 'Confirmar y subir'}</Text>}
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </OpcionAdmin>
            {esAdminGeneral && <OpcionAdmin {...opc('resumenClases')} icono="bar-chart-2" titulo="Resumen de clases" subtitulo="Clases por maestro, apoyos y lo que falta cubrir" onPress={() => navigation.navigate('ResumenClases')} />}
            {esAdminGeneral && <OpcionAdmin {...opc('resumenAsistencia')} icono="bar-chart-2" titulo="Resumen de asistencia" subtitulo="Gráficas por mes y por grupo" onPress={() => navigation.navigate('ResumenAsistencia')} />}
            <OpcionAdmin {...opc('ninos')} icono="edit-3" titulo="Niños" subtitulo="Corregir nombres y grupos, juntar repetidos o borrar">
              <ListaNinosAdmin isDark={isDark} />
            </OpcionAdmin>
                        {esAdminGeneral && (
            <>
            <OpcionAdmin {...opc('asistencia')} icono="download" titulo="Descargar asistencia" subtitulo="En CSV, de un grupo o de todos juntos">
              <Text style={[styles.topicSubtitle, { color: colors.textSub, marginBottom: 15 }]}>Descarga la asistencia en CSV: de un grupo o de todos juntos.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {['Todos', ...ORDEN_GRUPOS].map((g) => (
                  <TouchableOpacity key={g} onPress={() => setGrupoAsistencia(g)} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: grupoAsistencia === g ? colors.textMain : colors.cardBorder, backgroundColor: grupoAsistencia === g ? colors.textMain : colors.cardBg }}>
                    <Text style={{ color: grupoAsistencia === g ? colors.background : colors.textMain, fontWeight: '600', fontSize: 13 }}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText }]} placeholder="Mes (opcional, ej. Enero 2027)" placeholderTextColor={colors.textSub} value={mesAsistencia} onChangeText={setMesAsistencia} />
              <TouchableOpacity style={[styles.primaryButton, { marginTop: 12 }]} onPress={descargarAsistenciaCSV}>
                {descargandoAsistencia ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="download" size={16} color="#FFFFFF" />
                    <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Descargar CSV</Text>
                  </>
                )}
              </TouchableOpacity>
            </OpcionAdmin>
            <Text style={{ fontSize: 13, fontWeight: '700', letterSpacing: 0.5, color: colors.textSub, marginTop: 10, marginBottom: 10, marginLeft: 6 }}>Coritos</Text>
            <OpcionAdmin {...opc('nuevoCorito')} icono="music" titulo="Agregar corito" subtitulo="Audio, letra y grupos">
              <FormCorito isDark={isDark} onGuardado={() => mostrarMensaje('Corito guardado · ya aparece en Coritos')} />
            </OpcionAdmin>
            <OpcionAdmin {...opc('editarCoritos')} icono="edit-3" titulo="Editar o borrar coritos" subtitulo="Corrige título, letra, grupos o audio">
                            <ListaCoritosAdmin isDark={isDark} />
            </OpcionAdmin>
            </>
            )}
          </>
        )}
      </ScrollView>
      <ModalEdicion visible={!!maestroEditando} maestro={maestroEditando} onCancelar={() => setMaestroEditando(null)} onGuardar={guardarEdicion} isDark={isDark} />
      <AlertaPersonalizada {...alerta} />
    </SafeAreaView>
  );
}

// ==========================================
// NAVEGADOR PRINCIPAL Y PROVIDER
// ==========================================
// ==========================================
// PANTALLA: CALENDARIO DE ACTIVIDADES
// ==========================================
// El calendario usa los colores de su tarjeta de Inicio
const coloresCalendario = (isDark) => PALETA_MENU[isDark ? 'oscuro' : 'claro']['Calendario'];
// Versión fuerte (día elegido, botón + y botones principales)
const fuerteCalendario = (isDark) => {
  const p = coloresCalendario(isDark);
  return isDark ? p : { fondo: p.texto, texto: '#FFFFFF' };
};
const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_SEMANA_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
// "15:00:00" -> "3:00 pm"
const horaBonita = (h) => {
  const m = String(h || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return '';
  const hora = parseInt(m[1], 10);
  return `${hora % 12 || 12}:${m[2]} ${hora < 12 ? 'am' : 'pm'}`;
};
const diasEntre = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);

// Campo de fecha u hora con selector propio de la app (igual en celular, tablet y PC)
// Fecha: "AAAA-MM-DD". Hora: "HH:MM" en 24 horas.
const CampoFechaHora = ({ tipo, valor, onCambiar, isDark, etiqueta, opcional = false, conAnios = false, categoria = null }) => {
  const colors = getColors(isDark);
  const [abierto, setAbierto] = useState(false);
  const textoFecha = (f) => {
    if (!f) return '';
    const d = new Date(f + 'T00:00:00');
    return `${DIAS_SEMANA_CORTOS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  };
  const texto = tipo === 'date' ? textoFecha(valor) : horaBonita(valor);
  return (
    <>
      <TouchableOpacity onPress={() => setAbierto(true)} accessibilityLabel={etiqueta} style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.inputBg, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Feather name={tipo === 'date' ? 'calendar' : 'clock'} size={16} color={colors.textSub} />
        <Text style={{ flex: 1, fontSize: 15, color: texto ? colors.inputText : colors.textSub }} numberOfLines={1}>
                    {texto || (tipo === 'date' ? 'Elegir fecha' : opcional ? 'Opcional' : 'Elegir hora')}
        </Text>
      </TouchableOpacity>
      {abierto ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <View style={{ width: '100%', maxWidth: 360, backgroundColor: colors.cardBg, borderRadius: 28, borderWidth: 1, borderColor: colors.cardBorder, padding: 18 }}>
              {tipo === 'date' ? (
                <SelectorFecha
                  valor={valor}
                  isDark={isDark}
                  conAnios={conAnios}
                  categoria={categoria}
                  onElegir={(f) => {
                    onCambiar(f);
                    setAbierto(false);
                  }}
                />
              ) : (
                <SelectorHora
                  valor={valor}
                  isDark={isDark}
                  onElegir={(h) => {
                    onCambiar(h);
                    setAbierto(false);
                  }}
                />
              )}
                            {opcional && valor ? (
                <TouchableOpacity
                  onPress={() => {
                    onCambiar('');
                    setAbierto(false);
                  }}
                  style={{ marginTop: 6, height: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#E0806A' }}>Quitar hora</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={() => setAbierto(false)} style={{ marginTop: 6, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSub }}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
};

// Cuadrícula del mes: al tocar un día se elige
const SelectorFecha = ({ valor, isDark, onElegir, conAnios = false, categoria = null }) => {
  const colorSeccion = categoria ? PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria] : fuerteCalendario(isDark);
  const colors = getColors(isDark);
  const base = valor ? new Date(valor + 'T00:00:00') : new Date();
  const [mesVista, setMesVista] = useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const anio = mesVista.getFullYear();
  const numMes = mesVista.getMonth();
  const primero = new Date(anio, numMes, 1).getDay();
  const totalDias = new Date(anio, numMes + 1, 0).getDate();
  const hoyTexto = fechaISO(new Date());
  const celdas = [...Array(primero).fill(null), ...Array.from({ length: totalDias }, (_, i) => i + 1)];
  while (celdas.length % 7) celdas.push(null);
  const flecha = { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' };
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: conAnios ? 6 : 0 }}>
        {conAnios ? (
          <TouchableOpacity onPress={() => setMesVista(new Date(anio - 1, numMes, 1))} style={flecha} accessibilityLabel="Año anterior">
            <Feather name="chevrons-left" size={18} color={colors.textSub} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={() => setMesVista(new Date(anio, numMes - 1, 1))} style={flecha} accessibilityLabel="Mes anterior">
          <Feather name="chevron-left" size={18} color={colors.textSub} />
        </TouchableOpacity>
        <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: colors.textMain }}>
          {NOMBRES_MESES[numMes]} {anio}
        </Text>
        <TouchableOpacity onPress={() => setMesVista(new Date(anio, numMes + 1, 1))} style={flecha} accessibilityLabel="Mes siguiente">
          <Feather name="chevron-right" size={18} color={colors.textSub} />
        </TouchableOpacity>
        {conAnios ? (
          <TouchableOpacity onPress={() => setMesVista(new Date(anio + 1, numMes, 1))} style={flecha} accessibilityLabel="Año siguiente">
            <Feather name="chevrons-right" size={18} color={colors.textSub} />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {DIAS_SEMANA_CORTOS.map((d) => (
          <Text key={d} style={{ flex: 1, textAlign: 'center', fontSize: 11.5, color: colors.textSub }}>
            {d}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {celdas.map((d, i) => {
          if (!d) return <View key={'v' + i} style={{ width: `${100 / 7}%`, height: 44 }} />;
          const f = `${anio}-${String(numMes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const elegido = f === valor;
          const esHoy = f === hoyTexto;
          return (
            <View key={f} style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <TouchableOpacity onPress={() => onElegir(f)} accessibilityLabel={`${d} de ${NOMBRES_MESES[numMes]}`} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: elegido ? colorSeccion.fondo : 'transparent', borderWidth: esHoy && !elegido ? 1.5 : 0, borderColor: colors.textMain }}>
                <Text style={{ fontSize: 14.5, fontWeight: elegido || esHoy ? '800' : '500', color: elegido ? colorSeccion.texto : colors.textMain }}>{d}</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
};

// Hora, minutos (de 5 en 5) y am/pm, con botón Listo
const SelectorHora = ({ valor, isDark, onElegir }) => {
  const colors = getColors(isDark);
  const pc = fuerteCalendario(isDark);
  const m = String(valor || '').match(/^(\d{1,2}):(\d{2})/);
  const h24 = m ? parseInt(m[1], 10) : 19;
  const [hora, setHora] = useState(h24 % 12 || 12);
  const [minuto, setMinuto] = useState(m ? Math.round(parseInt(m[2], 10) / 5) * 5 % 60 : 0);
  const [pm, setPm] = useState(h24 >= 12);
  const resultado = () => `${String((hora % 12) + (pm ? 12 : 0)).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;
  const boton = (activo) => ({ width: '23%', height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: activo ? pc.fondo : colors.cardBorder, backgroundColor: activo ? pc.fondo : 'transparent' });
  const textoBoton = (activo) => ({ fontSize: 15, fontWeight: activo ? '800' : '600', color: activo ? pc.texto : colors.textMain });
  const etiqueta = { fontSize: 12.5, fontWeight: '700', color: colors.textSub, marginTop: 12, marginBottom: 8 };
  return (
    <View>
      <Text style={{ textAlign: 'center', fontSize: 38, fontWeight: '800', letterSpacing: -1, color: colors.textMain }}>{horaBonita(resultado())}</Text>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 8 }}>
        {[false, true].map((esPm) => (
          <TouchableOpacity key={String(esPm)} onPress={() => setPm(esPm)} style={{ paddingHorizontal: 22, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: pm === esPm ? pc.fondo : colors.cardBorder, backgroundColor: pm === esPm ? pc.fondo : 'transparent' }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: pm === esPm ? pc.texto : colors.textSub }}>{esPm ? 'pm' : 'am'}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={etiqueta}>Hora</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
          <TouchableOpacity key={h} onPress={() => setHora(h)} style={boton(hora === h)}>
            <Text style={textoBoton(hora === h)}>{h}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={etiqueta}>Minutos</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
        {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((mi) => (
          <TouchableOpacity key={mi} onPress={() => setMinuto(mi)} style={boton(minuto === mi)}>
            <Text style={textoBoton(minuto === mi)}>:{String(mi).padStart(2, '0')}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity onPress={() => onElegir(resultado())} style={{ marginTop: 16, height: 48, borderRadius: 999, backgroundColor: pc.fondo, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: pc.texto }}>Listo</Text>
      </TouchableOpacity>
    </View>
  );
};

// Días entre dos fechas "AAAA-MM-DD" (incluidas)
const diasDelRango = (desde, hasta) => {
  const lista = [];
  if (!desde || !hasta || hasta < desde) return lista;
  const d = new Date(desde + 'T12:00:00');
  while (lista.length < 62) {
    const f = fechaISO(d);
    if (f > hasta) break;
    lista.push(f);
    d.setDate(d.getDate() + 1);
  }
  return lista;
};
// Horario de una actividad en un día: { hora, hora_fin } (hora vacía = todo el día)
const horarioDe = (a, f) => {
  if (a.horarios && a.horarios[f]) return { hora: a.horarios[f].hora || '', hora_fin: a.horarios[f].hora_fin || '' };
  return { hora: a.hora ? String(a.hora).slice(0, 5) : '', hora_fin: a.hora_fin ? String(a.hora_fin).slice(0, 5) : '' };
};
const fechaCortaDia = (f) => {
  const d = new Date(f + 'T00:00:00');
  return `${DIAS_SEMANA_CORTOS[d.getDay()]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`;
};

// Ventana para agregar, editar o borrar una actividad del calendario (solo administradores)
const ModalActividad = ({ actividad, fechaInicial, isDark, onCerrar, onGuardado }) => {
  const colors = getColors(isDark);
  const pc = fuerteCalendario(isDark);
  const nueva = !actividad;
  const [nombre, setNombre] = useState(actividad ? actividad.actividad : '');
  const [lugar, setLugar] = useState(actividad ? actividad.lugar || '' : '');
  const [descripcion, setDescripcion] = useState(actividad ? actividad.descripcion || '' : '');
  const [inicio, setInicio] = useState(actividad ? actividad.fecha_inicio : fechaInicial);
  const [varios, setVarios] = useState(actividad ? actividad.fecha_inicio !== actividad.fecha_fin : false);
  const [fin, setFin] = useState(actividad ? actividad.fecha_fin : fechaInicial);
  const [todoElDia, setTodoElDia] = useState(actividad ? !actividad.hora && !actividad.horarios : false);
  const [hora, setHora] = useState(actividad && actividad.hora ? String(actividad.hora).slice(0, 5) : '');
  const [horaFin, setHoraFin] = useState(actividad && actividad.hora_fin ? String(actividad.hora_fin).slice(0, 5) : '');
  const [mismoHorario, setMismoHorario] = useState(actividad ? !actividad.horarios : true);
  const [horarios, setHorarios] = useState(actividad && actividad.horarios ? actividad.horarios : {});
  const diasRango = varios ? diasDelRango(inicio, fin) : [];
  const ponerHorario = (f, campoHora, valor) => setHorarios((h) => ({ ...h, [f]: { ...(h[f] || {}), [campoHora]: valor } }));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const campo = [styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, marginBottom: 0 }];
  const etiqueta = { fontSize: 13, fontWeight: '700', color: colors.textSub, marginTop: 14, marginBottom: 6 };

  const guardar = async () => {
    if (!nombre.trim()) return setError('Escribe el nombre de la actividad.');
    if (!inicio) return setError('Elige la fecha.');
    if (varios && (!fin || fin < inicio)) return setError('La fecha en que termina debe ser igual o después de la fecha en que empieza.');
        const porDia = varios && !mismoHorario;
    if (!porDia && !todoElDia && !hora) return setError('Elige la hora en que empieza o marca «Todo el día».');
    if (!porDia && !todoElDia && horaFin && horaFin <= hora) return setError('La hora en que termina debe ser después de la hora en que empieza.');
    let horariosGuardar = null;
    if (porDia) {
      horariosGuardar = {};
      for (const f of diasRango) {
        const h = horarios[f] || {};
        if (h.hora_fin && !h.hora) return setError(`El ${fechaCortaDia(f)} tiene hora de fin pero no de inicio.`);
        if (h.hora && h.hora_fin && h.hora_fin <= h.hora) return setError(`El ${fechaCortaDia(f)} termina antes de empezar.`);
        if (h.hora) horariosGuardar[f] = { hora: h.hora, hora_fin: h.hora_fin || null };
      }
    }
    setError('');
    setGuardando(true);
    const sinHora = porDia || todoElDia;
    const fila = { actividad: nombre.trim(), lugar: lugar.trim() || null, descripcion: descripcion.trim() || null, fecha_inicio: inicio, fecha_fin: varios ? fin : inicio, hora: sinHora ? null : hora, hora_fin: sinHora ? null : horaFin || null, horarios: horariosGuardar };
    const { error: e } = nueva ? await supabase.from('actividades').insert([fila]) : await supabase.from('actividades').update(fila).eq('id', actividad.id);
    setGuardando(false);
    if (e) return setError('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    onGuardado(inicio);
  };
  const eliminar = async () => {
    if (!borrar) return setBorrar(true);
    setGuardando(true);
    const { error: e } = await supabase.from('actividades').delete().eq('id', actividad.id);
    setGuardando(false);
    if (e) return setError('No se pudo borrar. Revisa tu conexión e intenta de nuevo.');
    onGuardado(null);
  };
  const interruptor = (texto, valor, onCambiar) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
      <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.textMain }}>{texto}</Text>
      <Interruptor value={valor} onValueChange={onCambiar} color={pc.fondo} isDark={isDark} />
    </View>
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 14 }}>
        <View style={{ width: '100%', maxWidth: 520, maxHeight: '92%', backgroundColor: colors.cardBg, borderRadius: 32, borderWidth: 1, borderColor: colors.cardBorder, overflow: 'hidden' }}>
          <ScrollView contentContainerStyle={{ padding: 22 }} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, fontSize: 19, fontWeight: '800', color: colors.textMain }}>{nueva ? 'Nueva actividad' : 'Editar actividad'}</Text>
              <TouchableOpacity onPress={onCerrar} accessibilityLabel="Cerrar" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 }}>
                <Feather name="x" size={20} color={colors.textSub} />
              </TouchableOpacity>
            </View>
            <Text style={etiqueta}>Actividad</Text>
            <TextInput style={campo} value={nombre} onChangeText={setNombre} placeholder="Ej. Reunión de jóvenes" placeholderTextColor={colors.textSub} />
            <Text style={etiqueta}>Lugar</Text>
            <TextInput style={campo} value={lugar} onChangeText={setLugar} placeholder="Opcional: dirección o link de Maps / Waze" placeholderTextColor={colors.textSub} autoCapitalize="none" />
            {interruptor('Dura varios días', varios, setVarios)}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={etiqueta}>{varios ? 'Empieza' : 'Fecha'}</Text>
                <CampoFechaHora tipo="date" valor={inicio} onCambiar={setInicio} isDark={isDark} etiqueta={varios ? 'Empieza' : 'Fecha'} />
              </View>
              {varios ? (
                <View style={{ flex: 1 }}>
                  <Text style={etiqueta}>Termina</Text>
                  <CampoFechaHora tipo="date" valor={fin} onCambiar={setFin} isDark={isDark} etiqueta="Termina" />
                </View>
              ) : null}
            </View>
                        {varios ? interruptor('Mismo horario todos los días', mismoHorario, setMismoHorario) : null}
            {!varios || mismoHorario ? (
              <>
                {interruptor('Todo el día', todoElDia, setTodoElDia)}
                {!todoElDia ? (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={etiqueta}>Empieza</Text>
                      <CampoFechaHora tipo="time" valor={hora} onCambiar={setHora} isDark={isDark} etiqueta="Hora en que empieza" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={etiqueta}>Termina</Text>
                      <CampoFechaHora tipo="time" valor={horaFin} onCambiar={setHoraFin} isDark={isDark} etiqueta="Hora en que termina" opcional />
                    </View>
                  </View>
                ) : null}
              </>
            ) : (
              <View style={{ marginTop: 6 }}>
                <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 8, marginBottom: 4 }}>Deja un día sin hora si dura todo el día.</Text>
                {diasRango.map((f, i) => {
                  const h = horarios[f] || {};
                  return (
                    <View key={f} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.cardBorder }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textMain, marginBottom: 6 }}>{fechaCortaDia(f)}</Text>
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <CampoFechaHora tipo="time" valor={h.hora || ''} onCambiar={(v) => ponerHorario(f, 'hora', v)} isDark={isDark} etiqueta={`Empieza el ${fechaCortaDia(f)}`} opcional />
                        </View>
                        <View style={{ flex: 1 }}>
                          <CampoFechaHora tipo="time" valor={h.hora_fin || ''} onCambiar={(v) => ponerHorario(f, 'hora_fin', v)} isDark={isDark} etiqueta={`Termina el ${fechaCortaDia(f)}`} opcional />
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            <Text style={etiqueta}>Descripción</Text>
            <TextInput style={[campo, { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' }]} value={descripcion} onChangeText={setDescripcion} placeholder="Opcional" placeholderTextColor={colors.textSub} multiline />
            {error ? <Text style={{ fontSize: 13, color: '#E0806A', marginTop: 12 }}>{error}</Text> : null}
            <TouchableOpacity onPress={guardar} disabled={guardando} style={{ marginTop: 18, height: 50, borderRadius: 999, backgroundColor: pc.fondo, alignItems: 'center', justifyContent: 'center' }}>
              {guardando ? <ActivityIndicator color={pc.texto} /> : <Text style={{ fontSize: 15, fontWeight: '800', color: pc.texto }}>Guardar</Text>}
            </TouchableOpacity>
            {!nueva ? (
              <TouchableOpacity onPress={eliminar} disabled={guardando} style={{ marginTop: 10, height: 46, borderRadius: 999, borderWidth: 1, borderColor: borrar ? '#E0806A' : colors.cardBorder, backgroundColor: borrar ? 'rgba(224, 128, 106, 0.15)' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#E0806A' }}>{borrar ? 'Toca otra vez para borrarla' : 'Borrar actividad'}</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ==========================================
// PANTALLA: PETICIONES DE ORACIÓN
// Cualquiera envía; todos ven las publicadas (2 semanas); el encargado de peticiones las aprueba y las marca como oradas
// ==========================================
const CATEGORIAS_PETICION = [
  { valor: 'Acción de gracias', icono: 'sun', claro: { fondo: '#F3D9A4', texto: '#6B4A0E' }, oscuro: { fondo: '#C9A55E', texto: '#2E2106' } },
  { valor: 'Salud', icono: 'activity', claro: { fondo: '#BFDCD3', texto: '#1F5546' }, oscuro: { fondo: '#7FB3A6', texto: '#10302A' } },
  { valor: 'Espiritual', icono: 'book-open', claro: { fondo: '#D4CBEA', texto: '#3F3170' }, oscuro: { fondo: '#9B8AC4', texto: '#1E1638' } },
  { valor: 'Otros', icono: 'more-horizontal', claro: { fondo: '#DCD8D1', texto: '#46433D' }, oscuro: { fondo: '#A39E95', texto: '#24221E' } },
];
const LARGO_PETICION = 600;

// Palabras que activan el recordatorio (no bloquean): bienes materiales y mascotas
const PALABRAS_NO_ADMITIDAS = /\b(mascotas?|animal(es|ito|itos)?|perr[oa]s?|perrit[oa]s?|cachorr[oa]s?|lomitos?|gat[oa]s?|gatit[oa]s?|michis?|pajar(o|os|ito|itos)|aves?|periquit[oa]s?|pericos?|loros?|canarios?|pez|peces|pececitos?|pescaditos?|tortugas?|tortuguitas?|conej[oa]s?|conejit[oa]s?|hamsters?|cuy(o|os|es)?|caball[oa]s?|vacas?|borreg[oa]s?|chiv[oa]s?|gallinas?|pollit[oa]s?|patit[oa]s?|iguanas?|serpientes?|culebras?|casas?|departamentos?|terrenos?|carros?|coches?|autos?|camionetas?|motos?|dinero|creditos?|prestamos?|negocios?|ventas?|vender|comprar|loteria)\b/;
const tocaNoAdmitido = (t) => PALABRAS_NO_ADMITIDAS.test(sinAcentos(t).toLowerCase());
const DIAS_PUBLICADA = 14;
const MOTIVOS_NO_PUBLICAR = ['Bienes materiales o mascotas', 'Otro motivo'];
// Fecha hasta la que se ve una petición publicada (2 semanas desde que se aprobó)
const publicadaHasta = (p) => (p.publicada_en ? new Date(new Date(p.publicada_en).getTime() + DIAS_PUBLICADA * 86400000) : null);
const sigueVisible = (p) => p.visibilidad !== 'encargado' && p.publicacion === 'Publicada' && publicadaHasta(p) > new Date();

function PeticionesScreen({ navigation, route }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const esAdmin = puedeArea('peticiones');
  const yo = (usuarioActivoGlobal || '').toLowerCase();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Petición'];
  const tono = (c) => (isDark ? c.oscuro : c.claro);
  const [vista, setVista] = useState(esAdmin && route?.params?.vista === 'recibidas' ? 'recibidas' : route?.params?.vista === 'enviar' ? 'enviar' : 'todas');
  const [categoria, setCategoria] = useState(null);
  const [visibilidad, setVisibilidad] = useState('publica');
  const [texto, setTexto] = useState('');
  const [editando, setEditando] = useState(null); // la petición propia que se está editando
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [peticiones, setPeticiones] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState(route?.params?.filtro === 'orar' ? 'orar' : 'aprobar');
  const [filtro, setFiltro] = useState('Todas');
  const [rechazando, setRechazando] = useState(null); // petición que el encargado no va a publicar
  const [mapaNombres, setMapaNombres] = useState({}); // usuario → nombre completo
  const [motivoTexto, setMotivoTexto] = useState(''); // lo que escribe el encargado en «Otro motivo»
  const [corrigiendo, setCorrigiendo] = useState(null); // petición que el encargado está corrigiendo
  const [textoCorregido, setTextoCorregido] = useState('');
  const [motivo, setMotivo] = useState(MOTIVOS_NO_PUBLICAR[0]);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });
  const cerrarAlerta = () => setAlerta((a) => ({ ...a, visible: false }));

  // La base de datos decide qué llega: las públicas vigentes y las propias; el encargado y el admin, todas
  const cargar = async () => {
    const { data, error } = await supabase.from('peticiones_oracion').select('id, creado_en, nombre_usuario, categoria, texto, estado, orada_en, editado_en, visibilidad, publicacion, publicada_en, motivo').order('creado_en', { ascending: false }).limit(500);
    setPeticiones(error ? [] : data || []);
  };
    useEffect(() => {
    cargar();
    cargarMapaNombres().then(setMapaNombres);
  }, []);

  const limpiar = () => {
    setCategoria(null);
    setVisibilidad('publica');
    setTexto('');
    setEditando(null);
    setMensaje('');
  };
  const enviar = async () => {
    if (!categoria) return setMensaje('Elige una categoría.');
    if (texto.trim().length < 3) return setMensaje('Escribe tu petición.');
    setMensaje('');
    setEnviando(true);
    const { error } = editando
      ? await supabase.from('peticiones_oracion').update({ categoria, texto: texto.trim(), visibilidad }).eq('id', editando.id)
      : await supabase.from('peticiones_oracion').insert([{ nombre_usuario: usuarioActivoGlobal, categoria, texto: texto.trim(), visibilidad }]);
    setEnviando(false);
    if (error) return setMensaje('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    const eraEdicion = !!editando;
    const publica = visibilidad === 'publica';
    limpiar();
    setAlerta({
      visible: true,
      titulo: eraEdicion ? 'Petición actualizada' : 'Petición enviada',
      mensaje: publica ? 'Gracias por compartirla. Se publicará cuando el encargado de peticiones la apruebe.' : 'Gracias por compartirla. Solo el encargado de peticiones la verá.',
      onConfirmar: cerrarAlerta,
      isDark,
      themeColor: paleta.fondo,
    });
    cargar();
  };
  const editar = (p) => {
    setEditando(p);
    setCategoria(p.categoria);
    setVisibilidad(p.visibilidad || 'publica');
    setTexto(p.texto);
    setMensaje('');
    setVista('enviar');
  };
  const borrar = (p) =>
    setAlerta({
      visible: true,
      titulo: 'Borrar petición',
      mensaje: '¿Seguro que quieres borrarla?',
      textoConfirmar: 'Sí, borrar',
      onCancelar: cerrarAlerta,
      isDark,
      themeColor: paleta.fondo,
      onConfirmar: async () => {
        cerrarAlerta();
        await supabase.from('peticiones_oracion').delete().eq('id', p.id);
        if (editando && editando.id === p.id) limpiar();
        cargar();
      },
    });
  const marcar = async (p) => {
    const orada = p.estado !== 'Orada';
    setPeticiones((lista) => lista.map((x) => (x.id === p.id ? { ...x, estado: orada ? 'Orada' : 'Pendiente' } : x)));
    const { error } = await supabase.from('peticiones_oracion').update({ estado: orada ? 'Orada' : 'Pendiente' }).eq('id', p.id);
    if (error) cargar();
  };
  const aprobar = async (p) => {
    setPeticiones((lista) => lista.map((x) => (x.id === p.id ? { ...x, publicacion: 'Publicada', publicada_en: new Date().toISOString(), motivo: null } : x)));
    const { error } = await supabase.from('peticiones_oracion').update({ publicacion: 'Publicada' }).eq('id', p.id);
    if (error) cargar();
  };
    const noPublicar = async () => {
    const p = rechazando;
    const elegido = motivo === 'Otro motivo' ? motivoTexto.trim() : motivo;
    setRechazando(null);
    setPeticiones((lista) => lista.map((x) => (x.id === p.id ? { ...x, publicacion: 'No publicada', motivo: elegido } : x)));
    const { error } = await supabase.from('peticiones_oracion').update({ publicacion: 'No publicada', motivo: elegido }).eq('id', p.id);
    if (error) cargar();
  };
  // El encargado corrige ortografía o palabras pegadas antes de aprobar
  const guardarCorreccion = async () => {
    const p = corrigiendo;
    const nuevo = textoCorregido.trim();
    setCorrigiendo(null);
    if (!nuevo || nuevo === p.texto) return;
    setPeticiones((lista) => lista.map((x) => (x.id === p.id ? { ...x, texto: nuevo } : x)));
    const { error } = await supabase.from('peticiones_oracion').update({ texto: nuevo }).eq('id', p.id);
    if (error) cargar();
  };

  const nombreDe = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u || '');
  const fechaPeticion = fechaHoraCorta;
  const diaCorto = (d) => `${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`;
  const todas = peticiones || [];
  const mias = todas.filter((p) => (p.nombre_usuario || '').toLowerCase() === yo);
  const publicas = todas.filter(sigueVisible).sort((a, b) => (a.publicada_en < b.publicada_en ? 1 : -1));
  const recibidas = esAdmin ? todas : [];
  const porAprobar = recibidas.filter((p) => p.visibilidad !== 'encargado' && p.publicacion === 'Por aprobar');
  const porOrar = recibidas.filter((p) => p.estado !== 'Orada' && (p.visibilidad === 'encargado' || p.publicacion === 'Publicada'));
  const oradas = recibidas.filter((p) => p.estado === 'Orada');
  const noPublicadas = recibidas.filter((p) => p.publicacion === 'No publicada');
  const grupos = { aprobar: porAprobar, orar: porOrar, oradas, no: noPublicadas, todas: recibidas };
  const lista = (grupos[filtroEstado] || recibidas).filter((p) => filtro === 'Todas' || p.categoria === filtro);
  const ancha = columnas >= 2;
  const base = columnas >= 3 ? '32.2%' : columnas === 2 ? '48.9%' : '100%';
  const etiquetaCategoria = (p) => {
    const c = CATEGORIAS_PETICION.find((x) => x.valor === p.categoria) || CATEGORIAS_PETICION[3];
    const t = tono(c);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.fondo, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
        <Feather name={c.icono} size={12} color={t.texto} />
        <Text style={{ fontSize: 12, fontWeight: '800', color: t.texto }}>{p.categoria}</Text>
      </View>
    );
  };
  // Estado de una petición (para el dueño y para el encargado)
  const COLORES_ESTADO = {
    aprobar: isDark ? { fondo: '#C9A55E', texto: '#2E2106' } : { fondo: '#F3D9A4', texto: '#6B4A0E' },
    publicada: isDark ? { fondo: '#7FB3A6', texto: '#10302A' } : { fondo: '#BFDCD3', texto: '#1F5546' },
    no: isDark ? { fondo: '#C98A80', texto: '#3A1410' } : { fondo: '#F0C6BE', texto: '#6E2A20' },
    gris: isDark ? { fondo: '#A39E95', texto: '#24221E' } : { fondo: '#DCD8D1', texto: '#46433D' },
  };
  const estadoDe = (p) => {
    if (p.visibilidad === 'encargado') return { icono: 'lock', texto: 'Solo el encargado', c: COLORES_ESTADO.gris };
    if (p.publicacion === 'No publicada') return { icono: 'x-circle', texto: 'No se publicó', c: COLORES_ESTADO.no };
    if (p.publicacion === 'Publicada') return sigueVisible(p) ? { icono: 'eye', texto: `Publicada hasta el ${diaCorto(publicadaHasta(p))}`, c: COLORES_ESTADO.publicada } : { icono: 'eye-off', texto: 'Ya no se muestra', c: COLORES_ESTADO.gris };
    return { icono: 'clock', texto: 'Por aprobar', c: COLORES_ESTADO.aprobar };
  };
  const pastillaEstado = (p) => {
    const e = estadoDe(p);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: e.c.fondo, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
        <Feather name={e.icono} size={11} color={e.c.texto} />
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: e.c.texto }}>{e.texto}</Text>
      </View>
    );
  };
  const botonChico = (icono, textoBoton, onPress, lleno) => (
    <TouchableOpacity onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: lleno ? paleta.fondo : colors.cardBorder, backgroundColor: lleno ? paleta.fondo : 'transparent' }}>
      <Feather name={icono} size={14} color={lleno ? paleta.texto : colors.textSub} />
      <Text style={{ fontSize: 13, fontWeight: '700', color: lleno ? paleta.texto : colors.textSub }}>{textoBoton}</Text>
    </TouchableOpacity>
  );
  const sello = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
      <Feather name="check-circle" size={14} color={isDark ? '#9FD3BF' : '#2F6E5E'} />
      <Text style={{ fontSize: 12.5, fontWeight: '700', color: isDark ? '#9FD3BF' : '#2F6E5E' }}>Ya oramos por esta petición</Text>
    </View>
  );
  const tarjeta = (p, contenido) => (
    <View key={p.id} style={{ width: base, minWidth: 0, backgroundColor: colors.cardBg, borderRadius: 24, borderWidth: 1, borderColor: colors.cardBorder, padding: 16 }}>
      {contenido}
    </View>
  );
  const cuadricula = (hijos) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{hijos}</View>;
  const vacio = (t) => <Text style={{ fontSize: 14, color: colors.textSub, paddingVertical: 24, textAlign: 'center' }}>{t}</Text>;

  // ---------- Enviar ----------
  const opcionVisibilidad = (valor, icono, titulo, detalle) => {
    const activa = visibilidad === valor;
    return (
      <TouchableOpacity key={valor} onPress={() => setVisibilidad(valor)} style={{ flexGrow: 1, flexBasis: '45%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: activa ? paleta.texto : 'transparent', backgroundColor: activa ? paleta.fondo : colors.background }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: activa ? 'rgba(255,255,255,0.55)' : paleta.fondo }}>
          <Feather name={icono} size={17} color={paleta.texto} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14.5, fontWeight: '700', color: activa ? paleta.texto : colors.textMain }}>{titulo}</Text>
          <Text style={{ fontSize: 12, color: activa ? paleta.texto : colors.textSub, marginTop: 2 }}>{detalle}</Text>
        </View>
      </TouchableOpacity>
    );
  };
  const formulario = (
    <View style={{ backgroundColor: colors.cardBg, borderRadius: 28, borderWidth: 1, borderColor: editando ? paleta.fondo : colors.cardBorder, padding: 20 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textMain }}>{editando ? 'Editar tu petición' : '¿Por qué quieres que oremos?'}</Text>
      <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 4 }}>{editando ? 'Cambia lo que necesites y vuelve a enviarla.' : 'Elige una categoría y cuéntanos tu petición.'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
        {CATEGORIAS_PETICION.map((c) => {
          const activa = categoria === c.valor;
          const t = tono(c);
          return (
            <TouchableOpacity key={c.valor} onPress={() => setCategoria(c.valor)} accessibilityLabel={c.valor} style={{ flexGrow: 1, flexBasis: '45%', minHeight: 64, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: activa ? t.texto : 'transparent', backgroundColor: activa ? t.fondo : colors.background }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: activa ? 'rgba(255,255,255,0.55)' : t.fondo }}>
                <Feather name={c.icono} size={17} color={t.texto} />
              </View>
              <Text style={{ flex: 1, fontSize: 14.5, fontWeight: '700', color: activa ? t.texto : colors.textMain }}>{c.valor}</Text>
              {activa ? <Feather name="check" size={18} color={t.texto} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, marginTop: 18, marginBottom: 6 }}>Tu petición</Text>
      <TextInput
        style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, minHeight: 130, paddingTop: 14, textAlignVertical: 'top', marginBottom: 0 }]}
        value={texto}
        onChangeText={(t) => {
          setTexto(t.slice(0, LARGO_PETICION));
          setMensaje('');
        }}
        placeholder="Escribe aquí por qué quieres que oremos…"
        placeholderTextColor={colors.textSub}
        multiline
      />
      <Text style={{ fontSize: 11.5, color: colors.textSub, textAlign: 'right', marginTop: 4 }}>
        {texto.length}/{LARGO_PETICION}
      </Text>
      {tocaNoAdmitido(texto) ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: COLORES_ESTADO.aprobar.fondo, borderRadius: 18, padding: 12, marginTop: 8 }}>
          <Feather name="info" size={16} color={COLORES_ESTADO.aprobar.texto} style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, fontSize: 13, lineHeight: 18, color: COLORES_ESTADO.aprobar.texto }}>
            <Text style={{ fontWeight: '800' }}>Recuerda: </Text>no se publican peticiones por bienes materiales o mascotas.
          </Text>
        </View>
      ) : null}
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub, marginTop: 18, marginBottom: 8 }}>¿Quién puede verla?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {opcionVisibilidad('publica', 'users', 'Todos', 'Cuando el encargado la apruebe')}
        {opcionVisibilidad('encargado', 'lock', 'Solo el encargado', 'Nadie más la verá')}
      </View>
      {mensaje ? <Text style={{ fontSize: 13, color: '#E0806A', marginTop: 10 }}>{mensaje}</Text> : null}
      <TouchableOpacity onPress={enviar} disabled={enviando} style={{ marginTop: 16, height: 52, borderRadius: 999, backgroundColor: paleta.fondo, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: categoria && texto.trim() ? 1 : 0.55 }}>
        {enviando ? (
          <ActivityIndicator color={paleta.texto} />
        ) : (
          <>
            <Feather name={editando ? 'check' : 'send'} size={17} color={paleta.texto} />
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: paleta.texto }}>{editando ? 'Volver a enviar' : 'Enviar petición'}</Text>
          </>
        )}
      </TouchableOpacity>
      {editando ? (
        <TouchableOpacity onPress={limpiar} style={{ marginTop: 6, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSub }}>Cancelar edición</Text>
        </TouchableOpacity>
      ) : null}
            {visibilidad === 'encargado' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, justifyContent: 'center', paddingHorizontal: 10 }}>
          <Feather name="lock" size={12} color={colors.textSub} />
          <Text style={{ fontSize: 12, color: colors.textSub, textAlign: 'center' }}>Solo el encargado de peticiones puede verla.</Text>
        </View>
      ) : null}
    </View>
  );

  const misPeticiones =
    mias.length === 0 ? null : (
      <View style={{ marginTop: 22 }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.textMain, marginBottom: 10, marginLeft: 4 }}>Mis peticiones</Text>
        <View style={{ gap: 12 }}>
          {mias.map((p) => (
            <View key={p.id} style={{ backgroundColor: colors.cardBg, borderRadius: 24, borderWidth: 1, borderColor: colors.cardBorder, padding: 16, opacity: editando && editando.id === p.id ? 0.5 : 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {etiquetaCategoria(p)}
                {pastillaEstado(p)}
              </View>
              <Text style={{ fontSize: 14.5, lineHeight: 21, color: colors.textMain, marginTop: 10 }}>{p.texto}</Text>
              {p.publicacion === 'No publicada' && p.visibilidad !== 'encargado' ? <Text style={{ fontSize: 12.5, lineHeight: 18, color: COLORES_ESTADO.no.texto, backgroundColor: COLORES_ESTADO.no.fondo, borderRadius: 14, padding: 10, marginTop: 10, overflow: 'hidden' }}>Motivo: {(p.motivo || 'Otro motivo').replace(/[.\s]+$/, '')}. Puedes editarla y volver a enviarla.</Text> : null}
              {p.estado === 'Orada' ? sello : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
                <Text style={{ flex: 1, fontSize: 12, color: colors.textSub }}>{fechaPeticion(p.creado_en)}</Text>
                {botonChico('trash-2', 'Borrar', () => borrar(p))}
                {botonChico('edit-2', 'Editar', () => editar(p))}
              </View>
            </View>
          ))}
        </View>
      </View>
    );

  // ---------- Peticiones (todos) ----------
  const todasVista = (
    <View>
      <Text style={{ fontSize: 13, color: colors.textSub, marginBottom: 12, marginLeft: 4 }}>Peticiones de las últimas {DIAS_PUBLICADA / 7} semanas. Oremos unos por otros.</Text>
      {peticiones === null
        ? <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
        : publicas.length === 0
          ? vacio('No hay peticiones publicadas por ahora.')
          : cuadricula(
              publicas.map((p) =>
                tarjeta(
                  p,
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {etiquetaCategoria(p)}
                      <Text style={{ flex: 1, textAlign: 'right', fontSize: 12, color: colors.textSub }}>{fechaPeticion(p.publicada_en)}</Text>
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain, marginTop: 12 }}>{nombreDe(p.nombre_usuario)}</Text>
                    <Text style={{ fontSize: 14.5, lineHeight: 21, color: colors.textMain, marginTop: 6 }}>{p.texto}</Text>
                  </>,
                ),
              ),
            )}
    </View>
  );

  // ---------- Recibidas (encargado y admin) ----------
  const recibidasVista = (
    <View>
      <PildorasResumen
        opciones={[
          { valor: 'aprobar', texto: `Por aprobar (${porAprobar.length})` },
          { valor: 'orar', texto: `Por orar (${porOrar.length})` },
          { valor: 'oradas', texto: `Oradas (${oradas.length})` },
          { valor: 'no', texto: `No publicadas (${noPublicadas.length})` },
          { valor: 'todas', texto: `Todas (${recibidas.length})` },
        ]}
        valor={filtroEstado}
        onCambiar={setFiltroEstado}
        categoria="Petición"
        isDark={isDark}
      />
      <PildorasResumen opciones={['Todas', ...CATEGORIAS_PETICION.map((c) => c.valor)].map((v) => ({ valor: v, texto: v === 'Todas' ? 'Todas las categorías' : v }))} valor={filtro} onCambiar={setFiltro} categoria="Petición" isDark={isDark} />
      {peticiones === null
        ? <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
        : lista.length === 0
          ? vacio(filtroEstado === 'aprobar' ? 'No hay peticiones por aprobar.' : 'No hay peticiones aquí.')
          : cuadricula(
              lista.map((p) => {
                const pendiente = p.visibilidad !== 'encargado' && p.publicacion === 'Por aprobar';
                const noPub = p.publicacion === 'No publicada' && p.visibilidad !== 'encargado';
                return tarjeta(
                  p,
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {etiquetaCategoria(p)}
                      {pastillaEstado(p)}
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain, marginTop: 12 }}>{nombreDe(p.nombre_usuario)}</Text>
                    <Text style={{ fontSize: 14.5, lineHeight: 21, color: colors.textMain, marginTop: 6 }}>{p.texto}</Text>
                    {p.editado_en ? <Text style={{ fontSize: 11.5, color: colors.textSub, marginTop: 6, fontStyle: 'italic' }}>Editada {fechaPeticion(p.editado_en)}</Text> : null}
                    {noPub ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 8 }}>Motivo: {p.motivo || 'Otro motivo'}</Text> : null}
                    <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 10 }}>{fechaPeticion(p.creado_en)}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      {pendiente ? (
                        <>
                          {botonChico('edit-2', 'Corregir', () => {
                            setTextoCorregido(p.texto);
                            setCorrigiendo(p);
                          })}
                          {botonChico('x', 'No publicar', () => {
                            setMotivo(MOTIVOS_NO_PUBLICAR[0]);
                            setMotivoTexto('');
                            setRechazando(p);
                          })}
                          {botonChico('check', 'Aprobar', () => aprobar(p), true)}
                        </>
                      ) : noPub ? null : p.estado === 'Orada' ? (
                        botonChico('rotate-ccw', 'Orada · Desmarcar', () => marcar(p))
                      ) : (
                        botonChico('check', 'Marcar como orada', () => marcar(p), true)
                      )}
                    </View>
                  </>,
                );
              }),
            )}
    </View>
  );

  const pestanas = [
    { valor: 'todas', texto: 'Peticiones' },
    { valor: 'enviar', texto: 'Enviar' },
    ...(esAdmin ? [{ valor: 'recibidas', texto: `Recibidas${peticiones && porAprobar.length ? ` (${porAprobar.length})` : ''}` }] : []),
  ];
  const vistaAncha = ancha && vista !== 'enviar';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <View style={{ width: '95%', maxWidth: vistaAncha ? 1100 : 640, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }} accessibilityLabel="Regresar">
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={[styles.headerSoloText, { flex: 1 }]}>
            <Text style={[styles.titleMini, { color: colors.textMain }]}>PETICIONES DE ORACIÓN</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: colors.cardBg, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder, padding: 4, marginVertical: 10, alignSelf: 'center', width: '100%', maxWidth: esAdmin ? 520 : 420 }}>
          {pestanas.map((o) => (
            <TouchableOpacity key={o.valor} onPress={() => setVista(o.valor)} style={{ flex: 1, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: vista === o.valor ? paleta.fondo : 'transparent' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: vista === o.valor ? paleta.texto : colors.textSub }}>{o.texto}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ paddingTop: 4, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
          {vista === 'recibidas' && esAdmin ? (
            recibidasVista
          ) : vista === 'enviar' ? (
            <>
              {formulario}
              {misPeticiones}
            </>
          ) : (
            todasVista
          )}
        </ScrollView>
      </View>
      <Modal visible={!!rechazando} transparent animationType="fade" onRequestClose={() => setRechazando(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 420, backgroundColor: colors.cardBg, borderRadius: 28, padding: 22 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textMain }}>No publicar</Text>
            <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 4, marginBottom: 14 }}>{rechazando ? `${nombreDe(rechazando.nombre_usuario)} verá el motivo y podrá editarla para volver a enviarla.` : ''}</Text>
            {MOTIVOS_NO_PUBLICAR.map((m) => {
              const activo = motivo === m;
              return (
                <TouchableOpacity key={m} onPress={() => setMotivo(m)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, borderWidth: 2, borderColor: activo ? paleta.texto : 'transparent', backgroundColor: activo ? paleta.fondo : colors.background, marginBottom: 8 }}>
                  <Feather name={activo ? 'check-circle' : 'circle'} size={18} color={activo ? paleta.texto : colors.textSub} />
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: activo ? paleta.texto : colors.textMain }}>{m}</Text>
                </TouchableOpacity>
              );
            })}
            {motivo === 'Otro motivo' ? (
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, minHeight: 90, paddingTop: 12, textAlignVertical: 'top', marginBottom: 0, marginTop: 2 }]}
                value={motivoTexto}
                onChangeText={(t) => setMotivoTexto(t.slice(0, 200))}
                placeholder="Escribe el motivo para que sepa qué corregir…"
                placeholderTextColor={colors.textSub}
                multiline
                autoFocus
              />
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity onPress={() => setRechazando(null)} style={{ flex: 1, height: 48, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textSub }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={noPublicar} disabled={motivo === 'Otro motivo' && motivoTexto.trim().length < 3} style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: paleta.fondo, alignItems: 'center', justifyContent: 'center', opacity: motivo === 'Otro motivo' && motivoTexto.trim().length < 3 ? 0.5 : 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: paleta.texto }}>No publicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={!!corrigiendo} transparent animationType="fade" onRequestClose={() => setCorrigiendo(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 480, backgroundColor: colors.cardBg, borderRadius: 28, padding: 22 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textMain }}>Corregir petición</Text>
            <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 4, marginBottom: 14 }}>{corrigiendo ? `De ${nombreDe(corrigiendo.nombre_usuario)}. Corrige ortografía o palabras pegadas; después podrás aprobarla.` : ''}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.inputText, minHeight: 140, paddingTop: 12, textAlignVertical: 'top', marginBottom: 0 }]}
              value={textoCorregido}
              onChangeText={(t) => setTextoCorregido(t.slice(0, LARGO_PETICION))}
              multiline
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity onPress={() => setCorrigiendo(null)} style={{ flex: 1, height: 48, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textSub }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={guardarCorreccion} disabled={textoCorregido.trim().length < 3} style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: paleta.fondo, alignItems: 'center', justifyContent: 'center', opacity: textoCorregido.trim().length < 3 ? 0.5 : 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: paleta.texto }}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <AlertaPersonalizada {...alerta} />
    </SafeAreaView>
  );
}

// ==========================================
// RESUMEN DE PETICIONES (admin y encargado de peticiones)
// ==========================================
function ResumenPeticionesScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const permitido = puedeArea('peticiones');
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState(false);
    const [periodo, setPeriodo] = useState('mes');
  const [mapaNombres, setMapaNombres] = useState({});
  useEffect(() => {
    if (!permitido) return;
    cargarMapaNombres().then(setMapaNombres);
    traerTodo(() => supabase.from('peticiones_oracion').select('id, creado_en, nombre_usuario, categoria, texto, estado, orada_en, orada_por, editado_en, visibilidad, publicacion, publicada_en, motivo').order('creado_en', { ascending: true }).order('id', { ascending: true }))
      .then(setFilas)
      .catch(() => setError(true));
  }, []);
  const hoy = fechaISO(new Date());
  const { desde, hasta } = rangoPeriodo(periodo);
  const delPeriodo = (filas || []).filter((p) => fechaISO(new Date(p.creado_en)) >= desde && fechaISO(new Date(p.creado_en)) <= hasta);
  const cuenta = (f) => delPeriodo.filter(f).length;
  const total = delPeriodo.length;
  const privadas = cuenta((p) => p.visibilidad === 'encargado');
  const aprobadas = cuenta((p) => p.visibilidad !== 'encargado' && p.publicacion === 'Publicada');
  const noPublicadas = cuenta((p) => p.visibilidad !== 'encargado' && p.publicacion === 'No publicada');
  const porAprobar = cuenta((p) => p.visibilidad !== 'encargado' && p.publicacion === 'Por aprobar');
  const oradas = cuenta((p) => p.estado === 'Orada');
  const porCategoria = CATEGORIAS_PETICION.map((c) => ({ ...c, n: cuenta((p) => p.categoria === c.valor) }));
  const motivos = MOTIVOS_NO_PUBLICAR.map((m) => ({ motivo: m, valor: cuenta((p) => p.publicacion === 'No publicada' && (p.motivo === MOTIVOS_NO_PUBLICAR[0]) === (m === MOTIVOS_NO_PUBLICAR[0])) }));
  // Si se eligió un año, los 6 meses son los últimos de ese año
  const ahora = /^\d{4}$/.test(periodo) ? new Date(Number(periodo), 11, 1) : new Date();
  const seisMeses = [5, 4, 3, 2, 1, 0].map((k) => {
    const d = new Date(ahora.getFullYear(), ahora.getMonth() - k, 1);
    return { etiqueta: MESES_CORTOS[d.getMonth()], valor: (filas || []).filter((p) => claveMes(new Date(p.creado_en)) === claveMes(d)).length };
  });
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Petición'];
  const fila = (etiqueta, valor, color) => (
    <View key={etiqueta} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
      <Text style={{ width: 132, fontSize: 13, fontWeight: '600', color: colors.textMain }}>{etiqueta}</Text>
      <View style={{ flex: 1, height: 12, borderRadius: 99, backgroundColor: colors.background, overflow: 'hidden' }}>
        <View style={{ width: `${(valor / Math.max(1, total)) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: color }} />
      </View>
      <Text style={{ width: 30, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.textMain }}>{valor}</Text>
    </View>
  );
  const fechaHora = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return `${fechaISO(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const descargar = () =>
    descargarTablaCSV(
      `resumen-peticiones_${nombreArchivoPeriodo(periodo)}_${hoy}.csv`,
      ['Fecha', 'Usuario', 'Nombre', 'Categoría', 'Quién la ve', 'Publicación', 'Motivo', 'Publicada el', 'Orada', 'Orada el', 'Petición'],
      delPeriodo.map((x) => [fechaHora(x.creado_en), x.nombre_usuario, ponerMayusculas(mapaNombres[(x.nombre_usuario || '').toLowerCase()] || x.nombre_usuario || ''), x.categoria, x.visibilidad === 'encargado' ? 'Solo el encargado' : 'Todos', x.visibilidad === 'encargado' ? '' : x.publicacion, x.publicacion === 'No publicada' ? x.motivo || 'Otro motivo' : '', fechaHora(x.publicada_en), x.estado === 'Orada' ? 'Sí' : 'No', fechaHora(x.orada_en), x.texto]),
    );
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Peticiones" subtitulo="Peticiones de oración" categoria="Petición" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={permitido && filas ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, marginTop: 8 }}>
          {!permitido ? (
            <SinDatosResumen texto="Esta sección es solo para el encargado de peticiones." isDark={isDark} />
          ) : (
            <>
              <PildorasResumen opciones={opcionesPeriodo((filas || []).map((p) => p.creado_en))} valor={periodo} onCambiar={setPeriodo} categoria="Petición" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la información. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !filas ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={total} etiqueta="Recibidas" detalle={`${total - privadas} para todos · ${privadas} solo encargado`} categoria="Petición" isDark={isDark} />
                    <DatoResumen valor={porAprobar} etiqueta="Por aprobar" detalle={`${aprobadas} aprobadas · ${noPublicadas} no publicadas`} categoria="Calendario" isDark={isDark} />
                    <DatoResumen valor={oradas} etiqueta="Oradas" detalle={`de ${total} recibidas`} categoria="Clases de niños" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo="Por categoría" subtitulo="Peticiones recibidas en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {total === 0 ? <SinDatosResumen texto="Todavía no hay peticiones en este periodo." isDark={isDark} /> : porCategoria.map((c) => fila(c.valor, c.n, (isDark ? c.oscuro : c.claro).fondo))}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Publicación" subtitulo="Las que eligieron «Todos»" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {total - privadas === 0 ? (
                        <SinDatosResumen texto="No hay peticiones para todos en este periodo." isDark={isDark} />
                      ) : (
                        <>
                          {fila('Aprobadas', aprobadas, isDark ? '#7FB3A6' : '#BFDCD3')}
                          {fila('Por aprobar', porAprobar, isDark ? '#C9A55E' : '#F3D9A4')}
                          {fila('No publicadas', noPublicadas, isDark ? '#C98A80' : '#F0C6BE')}
                          {noPublicadas > 0 ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 8 }}>{motivos.filter((m) => m.valor > 0).map((m) => `${m.motivo}: ${m.valor}`).join(' · ')}</Text> : null}
                        </>
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Por mes" subtitulo="Peticiones recibidas, últimos 6 meses" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <LineaResumen puntos={seisMeses} color={p.fondo} isDark={isDark} />
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// «Lugar» de una actividad: un link (Google Maps, Waze…) se abre tal cual; un domicilio se busca en Google Maps
const esLinkUbicacion = (t) => /^https?:\/\/\S+$/i.test(String(t || '').trim());
const abrirUbicacion = (lugar) => {
  const t = String(lugar || '').trim();
  if (!t) return;
  Linking.openURL(esLinkUbicacion(t) ? t : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t)}`);
};

function CalendarioScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const pc = coloresCalendario(isDark);
  const { width, height } = useWindowDimensions();
      const horizontal = width >= 760 && width > height;
    // Tablet en vertical: más ancho y la lista del día va debajo de la cuadrícula (sin ventana que sube)
  const tabletVertical = !horizontal && width >= 700;
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const hoy = fechaISO(new Date());
  const [mes, setMes] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [sel, setSel] = useState(hoy);
  const [abierta, setAbierta] = useState(false);
  const [actividades, setActividades] = useState([]);
  const [errorCarga, setErrorCarga] = useState(false);
  const [mios, setMios] = useState([]);
  const [zona, setZona] = useState({ w: 0, h: 0 });
  const [arribaCuadricula, setArribaCuadricula] = useState(0);
  const [altoZona, setAltoZona] = useState(0);
  const [editando, setEditando] = useState(null); // null = cerrado, 'nueva' o la actividad a editar
  const subir = useRef(new Animated.Value(0)).current;
  // Deslizar a la izquierda o a la derecha cambia de mes
  const deslizar = useRef(new Animated.Value(0)).current;
  const cambiarMesRef = useRef(null);
  const gestos = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => deslizar.setValue(Math.max(-60, Math.min(60, g.dx / 3))),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 50) return Animated.spring(deslizar, { toValue: 0, useNativeDriver: false }).start();
        const n = g.dx < 0 ? 1 : -1;
        Animated.timing(deslizar, { toValue: -n * 60, duration: 110, useNativeDriver: false }).start(() => {
          if (cambiarMesRef.current) cambiarMesRef.current(n);
          deslizar.setValue(n * 60);
          Animated.timing(deslizar, { toValue: 0, duration: 160, useNativeDriver: false }).start();
        });
      },
      onPanResponderTerminate: () => Animated.spring(deslizar, { toValue: 0, useNativeDriver: false }).start(),
      onPanResponderTerminationRequest: () => true,
    }),
  ).current;

  const cargar = () =>
    supabase
      .from('actividades')
      .select('id, fecha_inicio, fecha_fin, hora, hora_fin, horarios, actividad, lugar, descripcion')
      .order('fecha_inicio', { ascending: true })
      .then(({ data, error }) => {
        setErrorCarga(!!error);
        if (!error) setActividades(data || []);
      })
      .catch(() => setErrorCarga(true));
  useEffect(() => {
    cargar();
    supabase
      .from('actividades_recordatorios')
      .select('actividad_id')
      .then(({ data }) => setMios((data || []).map((r) => r.actividad_id)));
  }, []);
  useEffect(() => {
    Animated.timing(subir, { toValue: abierta ? 1 : 0, duration: 260, useNativeDriver: false }).start();
  }, [abierta]);

  // Colores de su tarjeta de Inicio: el día elegido va relleno y los días con actividad llevan un punto
  const colorFuerte = isDark ? pc.fondo : pc.texto;
  const textoFuerte = isDark ? pc.texto : '#FFFFFF';
  const anio = mes.getFullYear();
  const numMes = mes.getMonth();
  const totalDias = new Date(anio, numMes + 1, 0).getDate();
  const primero = new Date(anio, numMes, 1).getDay();
  const fechaDe = (d) => `${anio}-${String(numMes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const delDia = (f) =>
    actividades
      .filter((a) => a.fecha_inicio <= f && a.fecha_fin >= f)
      .sort((a, b) => {
        const va = a.fecha_inicio !== a.fecha_fin ? 0 : 1;
        const vb = b.fecha_inicio !== b.fecha_fin ? 0 : 1;
                const ha = horarioDe(a, f).hora;
        const hb = horarioDe(b, f).hora;
        return (ha ? 1 : 0) - (hb ? 1 : 0) || ha.localeCompare(hb) || va - vb;
      });
  const puntosDe = (f) => Math.min(3, actividades.filter((a) => a.fecha_inicio === f && a.fecha_fin === f).length);

  const cambiarMes = (n) => {
    const nuevo = new Date(anio, numMes + n, 1);
    setMes(nuevo);
    setSel(claveMes(nuevo) === hoy.slice(0, 7) ? hoy : fechaISO(nuevo));
    setAbierta(false);
  };
  cambiarMesRef.current = cambiarMes;
  const tocarDia = (f) => {
                setSel(f);
  };
  const alternarRecordatorio = async (id) => {
    const tengo = mios.includes(id);
    setMios(tengo ? mios.filter((x) => x !== id) : [...mios, id]);
    const { error } = tengo ? await supabase.from('actividades_recordatorios').delete().eq('actividad_id', id) : await supabase.from('actividades_recordatorios').insert([{ actividad_id: id }]);
    if (error) setMios(mios);
  };
  const alGuardar = (fecha) => {
    setEditando(null);
    cargar();
    if (fecha) {
      const d = new Date(fecha + 'T00:00:00');
      setMes(new Date(d.getFullYear(), d.getMonth(), 1));
                        setSel(fecha);
    }
  };

  // Cuadrícula del mes: siete columnas dentro de una tarjeta
  const grande = horizontal || tabletVertical;
  const celdas = [...Array(primero).fill(null), ...Array.from({ length: totalDias }, (_, i) => i + 1)];
  while (celdas.length % 7) celdas.push(null);
  // Punto: actividades de un solo día. Las de varios días llevan una píldora suave detrás de sus días
  const conActividad = (f) => actividades.some((a) => a.fecha_inicio === f && a.fecha_fin === f);
  const altoCelda = grande ? 60 : 50;
  const tamCirculo = grande ? 46 : 40;
  const pildoras = [];
  {
    const inicioMes = fechaDe(1);
    const finMes = fechaDe(totalDias);
    actividades
      .filter((a) => a.fecha_inicio !== a.fecha_fin && a.fecha_fin >= inicioMes && a.fecha_inicio <= finMes)
      .forEach((a) => {
        const desde = a.fecha_inicio < inicioMes ? 1 : parseInt(a.fecha_inicio.slice(8, 10), 10);
        const hasta = a.fecha_fin > finMes ? totalDias : parseInt(a.fecha_fin.slice(8, 10), 10);
        let d = desde;
        while (d <= hasta) {
          const idx = primero + d - 1;
          const col = idx % 7;
          const fin = Math.min(hasta, d + (6 - col));
          pildoras.push({ clave: `${a.id}-${d}`, fila: Math.floor(idx / 7), col, dias: fin - d + 1, pasada: a.fecha_fin < hoy });
          d = fin + 1;
        }
      });
  }

  const fechaSel = new Date(sel + 'T00:00:00');
  const listaSel = delDia(sel);
  const tituloDia = `${DIAS_SEMANA_LARGOS[fechaSel.getDay()]} ${fechaSel.getDate()} de ${NOMBRES_MESES[fechaSel.getMonth()].toLowerCase()}`;
  const flecha = { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' };
  const tarjeta = { backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder };

  const tarjetaMes = (
    <View style={[tarjeta, { borderRadius: 32, paddingHorizontal: grande ? 20 : 12, paddingTop: 16, paddingBottom: 10, marginTop: 6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, paddingHorizontal: 4 }}>
        <TouchableOpacity onPress={() => cambiarMes(-1)} hitSlop={4} style={flecha} accessibilityLabel="Mes anterior">
          <Feather name="chevron-left" size={18} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={{ flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', letterSpacing: 3, color: colors.textMain }}>{`${NOMBRES_MESES[numMes]} ${anio}`.toUpperCase()}</Text>
        <TouchableOpacity onPress={() => cambiarMes(1)} hitSlop={4} style={flecha} accessibilityLabel="Mes siguiente">
          <Feather name="chevron-right" size={18} color={colors.textMain} />
        </TouchableOpacity>
      </View>
      <Animated.View style={{ transform: [{ translateX: deslizar }], opacity: deslizar.interpolate({ inputRange: [-60, 0, 60], outputRange: [0.35, 1, 0.35] }) }}>
        <View style={{ flexDirection: 'row' }}>
          {DIAS_SEMANA_CORTOS.map((d) => (
            <Text key={d} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: colors.textSub, paddingVertical: 6 }}>
              {d}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', position: 'relative' }}>
          {pildoras.map((c) => (
            <View key={c.clave} style={{ pointerEvents: 'none', position: 'absolute', left: `${(c.col * 100) / 7}%`, width: `${(c.dias * 100) / 7}%`, top: c.fila * altoCelda + (altoCelda - tamCirculo) / 2, height: tamCirculo, paddingHorizontal: 3 }}>
              <View style={{ flex: 1, borderRadius: tamCirculo / 2, backgroundColor: pc.fondo, opacity: (isDark ? 0.3 : 0.45) * (c.pasada ? 0.5 : 1) }} />
            </View>
          ))}
          {celdas.map((d, i) => {
            if (!d) return <View key={'v' + i} style={{ width: `${100 / 7}%`, height: altoCelda }} />;
            const f = fechaDe(d);
            const esHoy = f === hoy;
            const esElegido = f === sel;
            const pasado = f < hoy;
            const hay = conActividad(f);
            return (
              <TouchableOpacity key={f} activeOpacity={0.7} onPress={() => tocarDia(f)} accessibilityLabel={`${d} de ${NOMBRES_MESES[numMes]}`} style={{ width: `${100 / 7}%`, height: altoCelda, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: tamCirculo, height: tamCirculo, borderRadius: tamCirculo / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: esElegido ? colorFuerte : 'transparent', borderWidth: esHoy && !esElegido ? 1.5 : 0, borderColor: colorFuerte }}>
                  <Text style={{ fontSize: grande ? 17 : 15.5, fontWeight: esElegido || esHoy ? '800' : '500', color: esElegido ? textoFuerte : esHoy ? colorFuerte : pasado ? colors.textSub : colors.textMain, opacity: pasado && !esElegido ? 0.6 : 1 }}>{d}</Text>
                  {hay ? <View style={{ position: 'absolute', bottom: grande ? 5 : 4, width: 7, height: 7, borderRadius: 4, backgroundColor: esElegido ? textoFuerte : colorFuerte }} /> : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );

  // Botón redondo (como el lápiz) para pedir o quitar el recordatorio
  const botonRedondo = (activo) => ({ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: activo ? pc.fondo : colors.cardBorder, backgroundColor: activo ? pc.fondo : 'transparent', alignItems: 'center', justifyContent: 'center' });
  const listaActividades = (
    <View style={{ marginTop: horizontal ? 6 : 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12, paddingHorizontal: 4 }}>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: colors.textMain }}>{tituloDia}</Text>
        {listaSel.length ? <Text style={{ fontSize: 13, color: colors.textSub }}>{listaSel.length === 1 ? '1 actividad' : `${listaSel.length} actividades`}</Text> : null}
      </View>
      {errorCarga ? (
        <View style={[tarjeta, { borderRadius: 24, paddingVertical: 14, paddingLeft: 20, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }]}>
          <Text style={{ flex: 1, fontSize: 14, color: colors.textMain }}>No se pudieron cargar las actividades. Revisa tu conexión.</Text>
          <TouchableOpacity onPress={cargar} accessibilityLabel="Reintentar" style={{ height: 40, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colorFuerte, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: textoFuerte }}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : listaSel.length === 0 ? (
        <View style={[tarjeta, { borderRadius: 24, paddingVertical: 18, paddingHorizontal: 20 }]}>
          <Text style={{ fontSize: 14, color: colors.textSub }}>Sin actividades este día</Text>
        </View>
      ) : null}
      {listaSel.map((a) => {
        const varios = a.fecha_inicio !== a.fecha_fin;
        const yaPaso = a.fecha_inicio <= hoy;
        const tengo = mios.includes(a.id);
        const h = horarioDe(a, sel);
        const [horaTxt, ampm] = h.hora ? horaBonita(h.hora).split(' ') : ['', ''];
        return (
          <View key={a.id} style={[tarjeta, { flexDirection: 'row', alignItems: 'center', borderRadius: 24, paddingVertical: 14, paddingLeft: 12, paddingRight: 12, marginBottom: 10 }]}>
            <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: pc.fondo }} />
            <View style={{ width: 66, alignItems: 'center' }}>
              {h.hora ? (
                <>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.textMain }}>{horaTxt}</Text>
                  <Text style={{ fontSize: 12, color: colors.textSub }}>{ampm}</Text>
                  {h.hora_fin ? <Text style={{ fontSize: 11, color: colors.textSub, marginTop: 2 }}>a {horaBonita(h.hora_fin)}</Text> : null}
                </>
              ) : (
                <>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textMain }}>Todo</Text>
                  <Text style={{ fontSize: 12, color: colors.textSub }}>el día</Text>
                </>
              )}
            </View>
            <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: colors.cardBorder, marginRight: 14 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15.5, fontWeight: '700', color: colors.textMain }}>{a.actividad}</Text>
              {a.lugar || varios ? (
                <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 3 }}>
                  {[esLinkUbicacion(a.lugar) ? 'Ver ubicación' : a.lugar, varios ? `Día ${diasEntre(a.fecha_inicio, sel) + 1} de ${diasEntre(a.fecha_inicio, a.fecha_fin) + 1}` : null].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
              {a.descripcion ? <Text style={{ fontSize: 13, color: colors.textSub, marginTop: 3 }}>{a.descripcion}</Text> : null}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginLeft: 10 }}>
              {a.lugar ? (
                <TouchableOpacity onPress={() => abrirUbicacion(a.lugar)} hitSlop={4} accessibilityLabel={`Abrir ubicación de ${a.actividad}`} style={botonRedondo(false)}>
                  <Feather name="map-pin" size={15} color={colors.textSub} />
                </TouchableOpacity>
              ) : null}
              {!yaPaso ? (
                <TouchableOpacity
                  onPress={() => {
                    alternarRecordatorio(a.id);
                    mostrarMensaje(tengo ? 'Ya no te lo recordaremos' : 'Te lo recordaremos');
                  }}
                  hitSlop={4}
                  accessibilityLabel={tengo ? `Quitar recordatorio de ${a.actividad}` : `Recordarme ${a.actividad}`}
                  style={botonRedondo(tengo)}
                >
                  <Feather name="bell" size={15} color={tengo ? pc.texto : colors.textSub} />
                </TouchableOpacity>
              ) : null}
              {esAdmin ? (
                <TouchableOpacity onPress={() => setEditando(a)} hitSlop={4} accessibilityLabel={`Editar ${a.actividad}`} style={botonRedondo(false)}>
                  <Feather name="edit-2" size={14} color={colors.textSub} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <View {...gestos.panHandlers} style={{ width: '95%', maxWidth: horizontal ? 1200 : tabletVertical ? 760 : 600, flex: 1, touchAction: 'pan-y' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MenuPrincipal'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }}>
            <Feather name="arrow-left" size={22} color={colors.textSub} />
          </TouchableOpacity>
          <View style={[styles.headerSoloText, { flex: 1 }]}>
            <Text style={[styles.titleMini, { color: colors.textMain }]}>CALENDARIO</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
            <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
          </TouchableOpacity>
        </View>
        {horizontal ? (
          <View style={{ flex: 1, flexDirection: 'row', gap: 28 }}>
            <View style={{ width: '46%', maxWidth: 540 }}>{tarjetaMes}</View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 110 }}>
              {listaActividades}
            </ScrollView>
          </View>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 110 }}>
            {tarjetaMes}
            {listaActividades}
          </ScrollView>
        )}
      </View>
      {/* Botón + para agregar actividad (administradores) */}
      {esAdmin ? (
        <TouchableOpacity onPress={() => setEditando('nueva')} accessibilityLabel="Agregar actividad" style={{ position: 'absolute', right: Math.max(22, (width - (horizontal ? 1200 : tabletVertical ? 760 : 600)) / 2), bottom: 26, width: 60, height: 60, borderRadius: 30, backgroundColor: colorFuerte, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
          <Feather name="plus" size={28} color={textoFuerte} />
        </TouchableOpacity>
      ) : null}
      {editando ? <ModalActividad actividad={editando === 'nueva' ? null : editando} fechaInicial={sel} isDark={isDark} onCerrar={() => setEditando(null)} onGuardado={alGuardar} /> : null}
    </SafeAreaView>
  );
}

// ==========================================
// RESÚMENES PARA EL ADMINISTRADOR (asistencia y Cena del Señor)
// ==========================================
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const inicialesDe = (n) =>
  (n || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
const fechaCorta = (f) => {
  const d = new Date(f + 'T00:00:00');
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`;
};
const fechaLarga = (f) => {
  const d = new Date(f + 'T00:00:00');
  return `${d.getDate()} de ${NOMBRES_MESES[d.getMonth()].toLowerCase()}`;
};
const claveMes = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
// Ancho de cada tarjeta: 1 columna en celular, 2 en tablet y 3 en PC (las anchas ocupan 2)
const anchoTarjeta = (columnas, ancha) => (columnas === 1 ? '100%' : columnas === 2 ? (ancha ? '100%' : '49.3%') : ancha ? '66.2%' : '32.4%');

const EncabezadoResumen = ({ titulo, subtitulo, categoria, navigation, isDark, columnas, onDescargar }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria] || PALETA_MENU[isDark ? 'oscuro' : 'claro']['Clases de niños'];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, width: '95%', maxWidth: columnas >= 2 ? 1100 : 850 }}>
      <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Admin'))} style={{ padding: 8, marginLeft: -8, marginRight: 4 }}>
        <Feather name="arrow-left" size={22} color={colors.textSub} />
      </TouchableOpacity>
      <View style={[styles.headerSoloText, { flex: 1 }]}>
        <Text style={[styles.titleMini, { color: colors.textMain }]}>{titulo.toUpperCase()}</Text>
        <Text style={[styles.subtitle, { color: getThemeColors(categoria, isDark).textDark }]}>{subtitulo}</Text>
      </View>
      {onDescargar ? (
        <TouchableOpacity onPress={onDescargar} accessibilityLabel="Descargar en Excel" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 999, backgroundColor: p.fondo, marginRight: 10 }}>
          <Feather name="download" size={15} color={p.texto} />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.texto }}>Excel</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity onPress={() => navigation.navigate('MenuPrincipal')}>
        <Image source={isDark ? require('./logo-white.png') : require('./logo-black.png')} style={{ width: 50, height: 36, resizeMode: 'contain' }} />
      </TouchableOpacity>
    </View>
  );
};

const PildorasResumen = ({ opciones, valor, onCambiar, categoria, isDark }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }} style={{ marginBottom: 14, flexGrow: 0 }}>
      {opciones.map((o) => {
        const activa = o.valor === valor;
        return (
          <TouchableOpacity key={o.valor} onPress={() => onCambiar(o.valor)} style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: activa ? p.fondo : colors.cardBorder, backgroundColor: activa ? p.fondo : colors.cardBg }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: activa ? p.texto : colors.textSub }}>{o.texto}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const DatoResumen = ({ valor, etiqueta, detalle, categoria, isDark }) => {
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria];
  return (
    <View style={{ flex: 1, backgroundColor: p.fondo, borderRadius: 28, paddingVertical: 16, paddingHorizontal: 14 }}>
      <Text style={{ fontSize: 30, fontWeight: '800', letterSpacing: -1, color: p.texto }}>{valor}</Text>
      <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.texto, marginTop: 2 }}>{etiqueta}</Text>
      {detalle ? <Text style={{ fontSize: 11.5, color: p.texto, opacity: 0.85, marginTop: 6 }}>{detalle}</Text> : null}
    </View>
  );
};

const TarjetaResumen = ({ titulo, subtitulo, ancho, isDark, children }) => {
  const colors = getColors(isDark);
  return (
    <View style={{ width: ancho, backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: 28, padding: 18, marginBottom: 14 }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textMain }}>{titulo}</Text>
      {subtitulo ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 3, marginBottom: 12 }}>{subtitulo}</Text> : null}
      {children}
    </View>
  );
};

const FilaResumen = ({ avatar, nombre, detalle, etiqueta, categoria, isDark, primera }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro'][categoria] || PALETA_MENU[isDark ? 'oscuro' : 'claro']['Clases de niños'];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: primera ? 0 : 1, borderTopColor: colors.cardBorder }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: p.fondo, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: p.texto }}>{avatar}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textMain }} numberOfLines={1}>
          {nombre}
        </Text>
        {detalle ? <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 1 }}>{detalle}</Text> : null}
      </View>
      {etiqueta ? (
        <View style={{ backgroundColor: colors.background, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSub }}>{etiqueta}</Text>
        </View>
      ) : null}
    </View>
  );
};

const SinDatosResumen = ({ texto, isDark }) => <Text style={{ fontSize: 13, color: getColors(isDark).textSub, paddingVertical: 8 }}>{texto}</Text>;

// Barras apiladas: una columna por domingo, un color por grupo
const BarrasApiladas = ({ columnas, isDark }) => {
  const colors = getColors(isDark);
  const alto = 170;
  const mayor = Math.max(1, ...columnas.map((c) => c.valores.reduce((a, v) => a + v.valor, 0)));
  const paso = mayor <= 20 ? 5 : mayor <= 60 ? 10 : 25;
  const tope = Math.ceil((mayor * 1.12) / paso) * paso;
  const lineas = [0, tope / 2, tope];
  return (
    <View style={{ height: alto + 26, marginTop: 8 }}>
      {lineas.map((v) => (
        <View key={v} style={{ position: 'absolute', left: 0, right: 0, top: alto - (v / tope) * alto, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: 24, fontSize: 10, color: colors.textSub, marginTop: -6 }}>{Math.round(v)}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.cardBorder }} />
        </View>
      ))}
      <View style={{ position: 'absolute', left: 28, right: 0, top: 0, height: alto + 26, flexDirection: 'row' }}>
        {columnas.map((c) => {
          const total = c.valores.reduce((a, v) => a + v.valor, 0);
          return (
            <View key={c.etiqueta} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ height: alto, justifyContent: 'flex-end', alignItems: 'center', width: '64%', maxWidth: 64 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textMain, marginBottom: 4 }}>{total}</Text>
                {c.valores
                  .filter((v) => v.valor > 0)
                  .reverse()
                  .map((v, i) => (
                    <View key={i} style={{ width: '100%', height: Math.max(3, (v.valor / tope) * alto - 2), marginTop: 2, borderRadius: 6, backgroundColor: v.color }} />
                  ))}
              </View>
              <Text style={{ fontSize: 11, color: colors.textSub, marginTop: 6 }}>{c.etiqueta}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

// Línea con área: tendencia de varios meses
const LineaResumen = ({ puntos, color, isDark }) => {
  const colors = getColors(isDark);
  const [ancho, setAncho] = useState(0);
  const alto = 130;
  const valores = puntos.map((p) => p.valor);
  const max = Math.max(...valores, 1);
  const min = Math.min(...valores);
  const rango = Math.max(1, max - min);
  const x = (i) => 18 + (i * (ancho - 36)) / Math.max(1, puntos.length - 1);
  const y = (v) => 24 + (alto - 24) * (1 - (v - min) / rango) * 0.85;
  const trazo = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)} ${y(p.valor)}`).join(' ');
  return (
    <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} style={{ height: alto + 26, marginTop: 6 }}>
      {ancho > 0 ? (
        <>
          <Svg width={ancho} height={alto} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Path d={`${trazo} L${x(puntos.length - 1)} ${alto} L${x(0)} ${alto} Z`} fill={color} opacity={0.18} />
            <Path d={trazo} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
            {puntos.map((p, i) => (
              <Circle key={i} cx={x(i)} cy={y(p.valor)} r={4.5} fill={color} />
            ))}
          </Svg>
          {puntos.map((p, i) => (
            <React.Fragment key={i}>
              <Text style={{ position: 'absolute', left: x(i) - 22, width: 44, textAlign: 'center', top: y(p.valor) - 22, fontSize: 11, fontWeight: '800', color: colors.textMain }}>{p.valor}</Text>
              <Text style={{ position: 'absolute', left: x(i) - 22, width: 44, textAlign: 'center', top: alto + 6, fontSize: 11, color: colors.textSub }}>{p.etiqueta}</Text>
            </React.Fragment>
          ))}
        </>
      ) : null}
    </View>
  );
};

// Cálculos del resumen de asistencia para un mes y un grupo ("Todos" = todos los grupos)
const calcularAsistencia = (filas, mes, grupo, orden = ORDEN_GRUPOS) => {
  const delGrupo = grupo === 'Todos' ? filas : filas.filter((f) => f.grupo === grupo);
  const enMes = (f, d) => f.fecha.slice(0, 7) === claveMes(d);
  // Promedio de niños por domingo (solo cuenta los domingos en que se tomó lista)
  const promedioDe = (lista) => {
    const fechas = new Set(lista.map((f) => f.fecha));
    return fechas.size ? lista.length / fechas.size : 0;
  };
  const delMes = delGrupo.filter((f) => enMes(f, mes));
  const anterior = new Date(mes.getFullYear(), mes.getMonth() - 1, 1);
  const promedio = promedioDe(delMes);
  const promedioAnterior = promedioDe(delGrupo.filter((f) => enMes(f, anterior)));
  const nombreDe = (f) => ponerMayusculas((f.ninos && f.ninos.nombre_completo) || 'Sin nombre');
  // Niños nuevos: su primera asistencia registrada (en cualquier grupo) cae en este mes
  const primera = {};
  filas.forEach((f) => {
    if (!primera[f.nino_id] || f.fecha < primera[f.nino_id].fecha) primera[f.nino_id] = f;
  });
  const nuevos = Object.values(primera)
    .filter((f) => enMes(f, mes) && (grupo === 'Todos' || f.grupo === grupo))
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
    .map((f) => ({ nombre: nombreDe(f), grupo: f.grupo, fecha: f.fecha }));
  const grupos = grupo === 'Todos' ? orden : [grupo];
  const fechas = [...new Set(delMes.map((f) => f.fecha))].sort();
  const porDomingo = fechas.map((fe) => ({ fecha: fe, porGrupo: grupos.map((g) => ({ grupo: g, valor: delMes.filter((f) => f.fecha === fe && f.grupo === g).length })) }));
  const porGrupo = grupos.map((g) => ({ grupo: g, valor: Math.round(promedioDe(delMes.filter((f) => f.grupo === g))) })).filter((x) => x.valor > 0 || grupo !== 'Todos');
  const seisMeses = [5, 4, 3, 2, 1, 0].map((k) => {
    const d = new Date(mes.getFullYear(), mes.getMonth() - k, 1);
    return { etiqueta: MESES_CORTOS[d.getMonth()], valor: Math.round(promedioDe(delGrupo.filter((f) => enMes(f, d)))) };
  });
  // Dejaron de venir: vinieron 3 veces o más en los 8 domingos anteriores y faltaron los últimos 3
  const finMes = fechaISO(new Date(mes.getFullYear(), mes.getMonth() + 1, 0));
  const fechasHasta = [...new Set(delGrupo.filter((f) => f.fecha <= finMes).map((f) => f.fecha))].sort();
  const ultimas = fechasHasta.slice(-3);
  const previas = fechasHasta.slice(-11, -3);
  let dejaron = [];
  if (ultimas.length === 3 && previas.length >= 4) {
    const porNino = {};
    delGrupo.forEach((f) => {
      if (f.fecha > finMes) return;
      const p = (porNino[f.nino_id] = porNino[f.nino_id] || { nombre: nombreDe(f), grupo: f.grupo, ultima: f.fecha, previas: 0, recientes: 0 });
      if (f.fecha >= p.ultima) {
        p.ultima = f.fecha;
        p.grupo = f.grupo;
      }
      if (previas.includes(f.fecha)) p.previas++;
      if (ultimas.includes(f.fecha)) p.recientes++;
    });
    dejaron = Object.values(porNino)
      .filter((p) => p.previas >= 3 && p.recientes === 0)
      .sort((a, b) => b.previas - a.previas);
  }
  return { promedio, promedioAnterior, distintos: new Set(delMes.map((f) => f.nino_id)).size, nuevos, porDomingo, porGrupo, seisMeses, dejaron, anterior };
};

function ResumenAsistenciaScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState(false);
  const [mes, setMes] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
    const [grupo, setGrupo] = useState('Todos');
  const [domingoVista, setDomingoVista] = useState(null);
  useEffect(() => {
    traerTodo(() => supabase.from('asistencia_clases').select('id, fecha, grupo, nino_id, ninos(nombre_completo)').order('fecha', { ascending: true }).order('id', { ascending: true }))
      .then(setFilas)
      .catch(() => setError(true));
  }, []);
  const cambiarMes = (n) => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1));
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const d = filas ? calcularAsistencia(filas, mes, grupo) : null;
  const descargar = () => {
    if (!filas) return;
    const lista = filas.filter((f) => f.fecha.slice(0, 7) === claveMes(mes) && (grupo === 'Todos' || f.grupo === grupo));
    descargarTablaCSV(
      `asistencia_${claveMes(mes)}${grupo === 'Todos' ? '' : '_' + grupo.replace(/\s+/g, '-')}.csv`,
      ['Fecha', 'Grupo', 'Niño'],
      lista.map((f) => [f.fecha, f.grupo, ponerMayusculas((f.ninos && f.ninos.nombre_completo) || 'Sin nombre')]),
    );
  };
  let comparacion = 'por domingo con lista';
  if (d && d.promedioAnterior > 0) {
    const cambio = Math.round(((d.promedio - d.promedioAnterior) / d.promedioAnterior) * 100);
    const mesAnt = NOMBRES_MESES[d.anterior.getMonth()].toLowerCase();
    comparacion = cambio === 0 ? `Igual que ${mesAnt}` : `${cambio > 0 ? '▲' : '▼'} ${Math.abs(cambio)}% vs ${mesAnt}`;
  }
    const nombreMes = `${NOMBRES_MESES[mes.getMonth()]} ${mes.getFullYear()}`;
  // Quiénes vinieron: por omisión, el último domingo del mes con lista
  const domingosLista = d ? d.porDomingo.map((x) => x.fecha) : [];
  const domingoElegido = domingosLista.includes(domingoVista) ? domingoVista : domingosLista[domingosLista.length - 1];
  const vinieron = (filas && domingoElegido ? filas.filter((f) => f.fecha === domingoElegido && (grupo === 'Todos' || f.grupo === grupo)) : []).map((f) => ({ grupo: f.grupo, nombre: ponerMayusculas((f.ninos && f.ninos.nombre_completo) || 'Sin nombre') }));
  const vinieronPorGrupo = (grupo === 'Todos' ? ORDEN_GRUPOS : [grupo])
    .map((g) => ({ grupo: g, nombres: vinieron.filter((v) => v.grupo === g).map((v) => v.nombre).sort((a, b) => a.localeCompare(b)) }))
    .filter((x) => x.nombres.length > 0);
  const flecha = { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardBg, alignItems: 'center', justifyContent: 'center' };
  const mostrarLista = (lista, armar) => (
    <>
      {lista.slice(0, 8).map(armar)}
      {lista.length > 8 ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 6 }}>y {lista.length - 8} más</Text> : null}
    </>
  );
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Asistencia" subtitulo="Clases de niños" categoria="Clases de niños" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={esAdmin && filas ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850 }}>
          {!esAdmin ? (
            <SinDatosResumen texto="Esta sección es solo para administradores." isDark={isDark} />
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginVertical: 10 }}>
                <TouchableOpacity onPress={() => cambiarMes(-1)} style={flecha} accessibilityLabel="Mes anterior">
                  <Feather name="chevron-left" size={18} color={colors.textSub} />
                </TouchableOpacity>
                <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textMain, minWidth: 150, textAlign: 'center' }}>{nombreMes}</Text>
                <TouchableOpacity onPress={() => cambiarMes(1)} style={flecha} accessibilityLabel="Mes siguiente">
                  <Feather name="chevron-right" size={18} color={colors.textSub} />
                </TouchableOpacity>
              </View>
              <PildorasResumen opciones={['Todos', ...ORDEN_GRUPOS].map((g) => ({ valor: g, texto: g }))} valor={grupo} onCambiar={setGrupo} categoria="Clases de niños" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la asistencia. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !d ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={Math.round(d.promedio)} etiqueta="Promedio por domingo" detalle={comparacion} categoria="Clases de niños" isDark={isDark} />
                    <DatoResumen valor={d.distintos} etiqueta="Niños distintos" detalle="en el mes" categoria="Calendario" isDark={isDark} />
                    <DatoResumen valor={d.nuevos.length} etiqueta="Niños nuevos" detalle={`llegaron en ${NOMBRES_MESES[mes.getMonth()].toLowerCase()}`} categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo="Niños por domingo" subtitulo="Cuántos niños vinieron cada domingo del mes" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
                      {d.porDomingo.length === 0 ? (
                        <SinDatosResumen texto="Todavía no hay lista tomada en este mes." isDark={isDark} />
                      ) : (
                        <>
                          <BarrasApiladas columnas={d.porDomingo.map((x) => ({ etiqueta: fechaCorta(x.fecha), valores: x.porGrupo.map((g) => ({ valor: g.valor, color: (paleta[g.grupo] || paleta['Niños']).fondo })) }))} isDark={isDark} />
                          {grupo === 'Todos' ? (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
                              {ORDEN_GRUPOS.map((g) => (
                                <View key={g} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                  <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: paleta[g].fondo }} />
                                  <Text style={{ fontSize: 11.5, color: colors.textSub }}>{g}</Text>
                                </View>
                              ))}
                            </View>
                          ) : null}
                        </>
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Promedio por grupo" subtitulo={`Niños por domingo en ${NOMBRES_MESES[mes.getMonth()].toLowerCase()}`} ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.porGrupo.length === 0 ? (
                        <SinDatosResumen texto="Sin datos en este mes." isDark={isDark} />
                      ) : (
                        d.porGrupo.map((g) => {
                          const mayor = Math.max(...d.porGrupo.map((x) => x.valor), 1);
                          return (
                            <View key={g.grupo} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
                              <Text style={{ width: 118, fontSize: 13, fontWeight: '600', color: colors.textMain }}>{g.grupo}</Text>
                              <View style={{ flex: 1, height: 12, borderRadius: 99, backgroundColor: colors.background, overflow: 'hidden' }}>
                                <View style={{ width: `${(g.valor / mayor) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: (paleta[g.grupo] || paleta['Niños']).fondo }} />
                              </View>
                              <Text style={{ width: 30, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.textMain }}>{g.valor}</Text>
                            </View>
                          );
                        })
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Últimos 6 meses" subtitulo="Promedio de niños por domingo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <LineaResumen puntos={d.seisMeses} color={isDark ? '#8FB9B1' : '#6FA79D'} isDark={isDark} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Dejaron de venir" subtitulo="Venían seguido y faltaron los últimos 3 domingos" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.dejaron.length === 0 ? <SinDatosResumen texto="Nadie por ahora." isDark={isDark} /> : mostrarLista(d.dejaron, (n, i) => <FilaResumen key={n.nombre + i} primera={i === 0} avatar={inicialesDe(n.nombre)} nombre={n.nombre} detalle={n.grupo} etiqueta={`Último: ${fechaCorta(n.ultima)}`} categoria={n.grupo} isDark={isDark} />)}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Llegaron este mes" subtitulo="Primera vez que se registran" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                                            {d.nuevos.length === 0 ? <SinDatosResumen texto="Nadie nuevo este mes." isDark={isDark} /> : mostrarLista(d.nuevos, (n, i) => <FilaResumen key={n.nombre + i} primera={i === 0} avatar={inicialesDe(n.nombre)} nombre={n.nombre} detalle={n.grupo} etiqueta={fechaCorta(n.fecha)} categoria={n.grupo} isDark={isDark} />)}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Quiénes vinieron" subtitulo="Elige un domingo para ver los nombres" ancho="100%" isDark={isDark}>
                      {domingosLista.length === 0 ? (
                        <SinDatosResumen texto="Todavía no hay lista tomada en este mes." isDark={isDark} />
                      ) : (
                        <>
                          <PildorasResumen opciones={domingosLista.map((f) => ({ valor: f, texto: fechaCorta(f) }))} valor={domingoElegido} onCambiar={setDomingoVista} categoria="Clases de niños" isDark={isDark} />
                          {vinieronPorGrupo.length === 0 ? (
                            <SinDatosResumen texto="Nadie registrado ese domingo en este grupo." isDark={isDark} />
                          ) : (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                              {vinieronPorGrupo.map((g) => {
                                const p = paleta[g.grupo] || paleta['Niños'];
                                return (
                                  <View key={g.grupo} style={{ flexGrow: 1, flexBasis: columnas === 1 ? '100%' : 260, minWidth: 0, borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, padding: 14 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                                      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: p.fondo, marginRight: 8 }} />
                                      <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: colors.textMain }}>{g.grupo}</Text>
                                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub }}>{g.nombres.length}</Text>
                                    </View>
                                    {g.nombres.map((n, i) => (
                                      <Text key={n + i} style={{ fontSize: 13.5, color: colors.textMain, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: colors.cardBorder }}>
                                        {n}
                                      </Text>
                                    ))}
                                  </View>
                                );
                              })}
                            </View>
                          )}
                        </>
                      )}
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Resumen de asistencia de jóvenes (encargado de jóvenes y admin general)
const ORDEN_JOVENES = ['Jóvenes', 'Visitas'];
function ResumenJovenesScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState(false);
  const [mes, setMes] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
    const [grupo, setGrupo] = useState('Todos');
  const [domingoVista, setDomingoVista] = useState(null);
  useEffect(() => {
    // Cada registro se acomoda como los de niños: grupo «Jóvenes» o «Visitas» según cómo vino ese domingo
    traerTodo(() => supabase.from('asistencia_jovenes').select('id, fecha, visita, joven_id, jovenes(nombre_completo)').order('fecha', { ascending: true }).order('id', { ascending: true }))
      .then((lista) => setFilas(lista.map((f) => ({ id: f.id, fecha: f.fecha, grupo: f.visita ? 'Visitas' : 'Jóvenes', nino_id: f.joven_id, ninos: f.jovenes }))))
      .catch(() => setError(true));
  }, []);
  const cambiarMes = (n) => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1));
  const esAdmin = puedeArea('jovenes');
  const d = filas ? calcularAsistencia(filas, mes, grupo, ORDEN_JOVENES) : null;
  const descargar = () => {
    if (!filas) return;
    const lista = filas.filter((f) => f.fecha.slice(0, 7) === claveMes(mes) && (grupo === 'Todos' || f.grupo === grupo));
    descargarTablaCSV(
      `asistencia-jovenes_${claveMes(mes)}${grupo === 'Todos' ? '' : '_' + grupo.replace(/\s+/g, '-')}.csv`,
      ['Fecha', 'Nombre', 'Visita'],
      lista.map((f) => [f.fecha, ponerMayusculas((f.ninos && f.ninos.nombre_completo) || 'Sin nombre'), f.grupo === 'Visitas' ? 'Sí' : 'No']),
    );
  };
  let comparacion = 'por domingo con lista';
  if (d && d.promedioAnterior > 0) {
    const cambio = Math.round(((d.promedio - d.promedioAnterior) / d.promedioAnterior) * 100);
    const mesAnt = NOMBRES_MESES[d.anterior.getMonth()].toLowerCase();
    comparacion = cambio === 0 ? `Igual que ${mesAnt}` : `${cambio > 0 ? '▲' : '▼'} ${Math.abs(cambio)}% vs ${mesAnt}`;
  }
    const nombreMes = `${NOMBRES_MESES[mes.getMonth()]} ${mes.getFullYear()}`;
  // Quiénes vinieron: por omisión, el último domingo del mes con lista
  const domingosLista = d ? d.porDomingo.map((x) => x.fecha) : [];
  const domingoElegido = domingosLista.includes(domingoVista) ? domingoVista : domingosLista[domingosLista.length - 1];
  const vinieron = (filas && domingoElegido ? filas.filter((f) => f.fecha === domingoElegido && (grupo === 'Todos' || f.grupo === grupo)) : []).map((f) => ({ grupo: f.grupo, nombre: ponerMayusculas((f.ninos && f.ninos.nombre_completo) || 'Sin nombre') }));
  const vinieronPorGrupo = (grupo === 'Todos' ? ORDEN_JOVENES : [grupo])
    .map((g) => ({ grupo: g, nombres: vinieron.filter((v) => v.grupo === g).map((v) => v.nombre).sort((a, b) => a.localeCompare(b)) }))
    .filter((x) => x.nombres.length > 0);
  const flecha = { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.cardBg, alignItems: 'center', justifyContent: 'center' };
  const mostrarLista = (lista, armar) => (
    <>
      {lista.slice(0, 8).map(armar)}
      {lista.length > 8 ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 6 }}>y {lista.length - 8} más</Text> : null}
    </>
  );
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Asistencia" subtitulo="Clase de jóvenes" categoria="Jóvenes" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={esAdmin && filas ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850 }}>
          {!esAdmin ? (
            <SinDatosResumen texto="Esta sección es solo para el encargado de jóvenes." isDark={isDark} />
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginVertical: 10 }}>
                <TouchableOpacity onPress={() => cambiarMes(-1)} style={flecha} accessibilityLabel="Mes anterior">
                  <Feather name="chevron-left" size={18} color={colors.textSub} />
                </TouchableOpacity>
                <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textMain, minWidth: 150, textAlign: 'center' }}>{nombreMes}</Text>
                <TouchableOpacity onPress={() => cambiarMes(1)} style={flecha} accessibilityLabel="Mes siguiente">
                  <Feather name="chevron-right" size={18} color={colors.textSub} />
                </TouchableOpacity>
              </View>
              <PildorasResumen opciones={['Todos', ...ORDEN_JOVENES].map((g) => ({ valor: g, texto: g }))} valor={grupo} onCambiar={setGrupo} categoria="Jóvenes" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la asistencia. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !d ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={Math.round(d.promedio)} etiqueta="Promedio por domingo" detalle={comparacion} categoria="Jóvenes" isDark={isDark} />
                    <DatoResumen valor={d.distintos} etiqueta="Personas distintas" detalle="en el mes" categoria="Calendario" isDark={isDark} />
                    <DatoResumen valor={d.nuevos.length} etiqueta="Llegaron por primera vez" detalle={`llegaron en ${NOMBRES_MESES[mes.getMonth()].toLowerCase()}`} categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo="Asistencia por domingo" subtitulo="Jóvenes y visitas de cada domingo del mes" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
                      {d.porDomingo.length === 0 ? (
                        <SinDatosResumen texto="Todavía no hay lista tomada en este mes." isDark={isDark} />
                      ) : (
                        <>
                          <BarrasApiladas columnas={d.porDomingo.map((x) => ({ etiqueta: fechaCorta(x.fecha), valores: x.porGrupo.map((g) => ({ valor: g.valor, color: (paleta[g.grupo] || paleta['Jóvenes']).fondo })) }))} isDark={isDark} />
                          {grupo === 'Todos' ? (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
                              {ORDEN_JOVENES.map((g) => (
                                <View key={g} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                  <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: paleta[g].fondo }} />
                                  <Text style={{ fontSize: 11.5, color: colors.textSub }}>{g}</Text>
                                </View>
                              ))}
                            </View>
                          ) : null}
                        </>
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Jóvenes y visitas" subtitulo={`Promedio por domingo en ${NOMBRES_MESES[mes.getMonth()].toLowerCase()}`} ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.porGrupo.length === 0 ? (
                        <SinDatosResumen texto="Sin datos en este mes." isDark={isDark} />
                      ) : (
                        d.porGrupo.map((g) => {
                          const mayor = Math.max(...d.porGrupo.map((x) => x.valor), 1);
                          return (
                            <View key={g.grupo} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
                              <Text style={{ width: 118, fontSize: 13, fontWeight: '600', color: colors.textMain }}>{g.grupo}</Text>
                              <View style={{ flex: 1, height: 12, borderRadius: 99, backgroundColor: colors.background, overflow: 'hidden' }}>
                                <View style={{ width: `${(g.valor / mayor) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: (paleta[g.grupo] || paleta['Jóvenes']).fondo }} />
                              </View>
                              <Text style={{ width: 30, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.textMain }}>{g.valor}</Text>
                            </View>
                          );
                        })
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Últimos 6 meses" subtitulo="Promedio de asistencia por domingo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <LineaResumen puntos={d.seisMeses} color={paleta['Jóvenes'].fondo} isDark={isDark} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Dejaron de venir" subtitulo="Venían seguido y faltaron los últimos 3 domingos" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.dejaron.length === 0 ? <SinDatosResumen texto="Nadie por ahora." isDark={isDark} /> : mostrarLista(d.dejaron, (n, i) => <FilaResumen key={n.nombre + i} primera={i === 0} avatar={inicialesDe(n.nombre)} nombre={n.nombre} detalle={n.grupo} etiqueta={`Último: ${fechaCorta(n.ultima)}`} categoria={n.grupo} isDark={isDark} />)}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Llegaron este mes" subtitulo="Primera vez que se registran" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                                            {d.nuevos.length === 0 ? <SinDatosResumen texto="Nadie nuevo este mes." isDark={isDark} /> : mostrarLista(d.nuevos, (n, i) => <FilaResumen key={n.nombre + i} primera={i === 0} avatar={inicialesDe(n.nombre)} nombre={n.nombre} detalle={n.grupo} etiqueta={fechaCorta(n.fecha)} categoria={n.grupo} isDark={isDark} />)}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Quiénes vinieron" subtitulo="Elige un domingo para ver los nombres" ancho="100%" isDark={isDark}>
                      {domingosLista.length === 0 ? (
                        <SinDatosResumen texto="Todavía no hay lista tomada en este mes." isDark={isDark} />
                      ) : (
                        <>
                          <PildorasResumen opciones={domingosLista.map((f) => ({ valor: f, texto: fechaCorta(f) }))} valor={domingoElegido} onCambiar={setDomingoVista} categoria="Jóvenes" isDark={isDark} />
                          {vinieronPorGrupo.length === 0 ? (
                            <SinDatosResumen texto="Nadie registrado ese domingo." isDark={isDark} />
                          ) : (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                              {vinieronPorGrupo.map((g) => {
                                const p = paleta[g.grupo] || paleta['Jóvenes'];
                                return (
                                  <View key={g.grupo} style={{ flexGrow: 1, flexBasis: columnas === 1 ? '100%' : 260, minWidth: 0, borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, padding: 14 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                                      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: p.fondo, marginRight: 8 }} />
                                      <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: colors.textMain }}>{g.grupo}</Text>
                                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSub }}>{g.nombres.length}</Text>
                                    </View>
                                    {g.nombres.map((n, i) => (
                                      <Text key={n + i} style={{ fontSize: 13.5, color: colors.textMain, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: colors.cardBorder }}>
                                        {n}
                                      </Text>
                                    ))}
                                  </View>
                                );
                              })}
                            </View>
                          )}
                        </>
                      )}
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Cálculos del resumen de la Cena del Señor entre dos fechas
const calcularCena = (turnos, maestros, desde, hasta) => {
  const enRango = turnos.filter((t) => t.fecha >= desde && t.fecha <= hasta);
  const nombres = {};
  maestros.forEach((m) => {
    nombres[(m.nombre_usuario || '').toLowerCase()] = ponerMayusculas(m.nombre_completo || m.nombre_usuario);
  });
  const nombreDe = (u) => nombres[(u || '').toLowerCase()] || u;
  const fechas = [...new Set(enRango.map((t) => t.fecha))].sort();
  const completos = fechas.filter((f) => enRango.filter((t) => t.fecha === f && t.estado === 'confirmado').length >= 7).length;
  // Cada lugar (domingo + posición) con sus invitaciones en orden
  const lugares = {};
  enRango.forEach((t) => {
    (lugares[`${t.fecha}|${t.posicion}`] = lugares[`${t.fecha}|${t.posicion}`] || []).push(t);
  });
  const resueltos = Object.values(lugares).filter((l) => l.some((t) => t.estado !== 'invitado'));
  const alaPrimera = resueltos.filter((l) => {
    const primero = [...l].sort((a, b) => a.id - b.id)[0];
    return primero.estado === 'confirmado' && !primero.asignado_por;
  }).length;
  const manuales = enRango.filter((t) => t.asignado_por);
  const invitaciones = enRango.filter((t) => !t.asignado_por && t.estado !== 'invitado');
  const acepto = invitaciones.filter((t) => t.estado === 'confirmado').length;
  const declino = invitaciones.filter((t) => t.estado === 'declinado').length;
  const sinRespuesta = invitaciones.length - acepto - declino;
  // Participación: lugares confirmados de cada hermano
  const part = {};
  enRango
    .filter((t) => t.estado === 'confirmado')
    .forEach((t) => {
      const p = (part[t.nombre_usuario.toLowerCase()] = part[t.nombre_usuario.toLowerCase()] || { nombre: nombreDe(t.nombre_usuario), preside: 0, mesa: 0 });
      if (t.posicion === 0) p.preside++;
      else p.mesa++;
    });
  const participacion = Object.values(part).sort((a, b) => b.preside + b.mesa - (a.preside + a.mesa) || a.nombre.localeCompare(b.nombre));
  // Más tiempo sin participar (entre los hermanos que pueden presidir o servir la mesa)
  const ultima = {};
  turnos
    .filter((t) => t.estado === 'confirmado' && t.fecha <= hasta)
    .forEach((t) => {
      const u = t.nombre_usuario.toLowerCase();
      if (!ultima[u] || t.fecha > ultima[u]) ultima[u] = t.fecha;
    });
  const hoy = new Date(fechaISO(new Date()) + 'T00:00:00');
  const sinParticipar = maestros
    .filter((m) => m.elegible_presidir || m.elegible_mesa)
    .map((m) => {
      const f = ultima[(m.nombre_usuario || '').toLowerCase()];
      const semanas = f ? Math.max(0, Math.floor((hoy - new Date(f + 'T00:00:00')) / (7 * 86400000))) : null;
      return { nombre: nombreDe(m.nombre_usuario), detalle: m.elegible_presidir && m.elegible_mesa ? 'Preside y mesa' : m.elegible_presidir ? 'Preside' : 'Mesa', semanas };
    })
    .sort((a, b) => (a.semanas === null ? -1 : b.semanas === null ? 1 : b.semanas - a.semanas))
    .slice(0, 5);
  // Responden poco: dejaron vencer 2 invitaciones o más
  const resp = {};
  invitaciones.forEach((t) => {
    const r = (resp[t.nombre_usuario.toLowerCase()] = resp[t.nombre_usuario.toLowerCase()] || { nombre: nombreDe(t.nombre_usuario), total: 0, acepto: 0, vencidas: 0 });
    r.total++;
    if (t.estado === 'confirmado') r.acepto++;
    if (t.estado === 'sin_respuesta' || t.estado === 'reemplazado') r.vencidas++;
  });
  const respondenPoco = Object.values(resp)
    .filter((r) => r.vencidas >= 2)
    .sort((a, b) => b.vencidas - a.vencidas);
  // Domingos difíciles: hubo que asignar lugares a mano
  const dificiles = [...new Set(manuales.map((t) => t.fecha))].sort().map((f) => {
    const pos = manuales
      .filter((t) => t.fecha === f)
      .map((t) => t.posicion)
      .sort((a, b) => a - b);
    const mesa = pos.filter((p) => p > 0);
    const partes = [];
    if (pos.includes(0)) partes.push('Preside');
    if (mesa.length) partes.push(`Mesa ${mesa.join(', ').replace(/, (\d+)$/, ' y $1')}`);
    return { fecha: f, cuantos: pos.length, lugares: partes.join(' y ') };
  });
  return { domingos: fechas.length, completos, alaPrimera: resueltos.length ? Math.round((alaPrimera / resueltos.length) * 100) : 0, manuales: manuales.length, invitaciones: invitaciones.length, acepto, declino, sinRespuesta, participacion, sinParticipar, respondenPoco, dificiles };
};

function ResumenCenaScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [periodo, setPeriodo] = useState('tres');
  useEffect(() => {
    Promise.all([traerTodo(() => supabase.from('cena_turnos').select('id, fecha, posicion, nombre_usuario, estado, asignado_por').order('fecha', { ascending: true }).order('id', { ascending: true })), supabase.from('maestros').select('nombre_usuario, nombre_completo, elegible_presidir, elegible_mesa')])
      .then(([turnos, { data }]) => setDatos({ turnos, maestros: data || [] }))
      .catch(() => setError(true));
  }, []);
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const { desde, hasta } = rangoPeriodo(periodo, proximoDomingo());
  const d = datos ? calcularCena(datos.turnos, datos.maestros, desde, hasta) : null;
  const descargar = () => {
    if (!datos) return;
    const nombreDe = mapaNombresDe(datos.maestros);
    const estados = { confirmado: 'Confirmó', declinado: 'No pudo', sin_respuesta: 'Sin respuesta', reemplazado: 'Reemplazado', invitado: 'Invitado' };
    const lista = datos.turnos.filter((t) => t.fecha >= desde && t.fecha <= hasta);
    descargarTablaCSV(
      `cena-del-senor_${nombreArchivoPeriodo(periodo)}_${fechaISO(new Date())}.csv`,
      ['Fecha', 'Lugar', 'Hermano', 'Estado', 'Asignado por'],
      lista.map((t) => [t.fecha, t.posicion === 0 ? 'Preside' : `Mesa ${t.posicion}`, nombreDe(t.nombre_usuario), estados[t.estado] || t.estado, t.asignado_por ? nombreDe(t.asignado_por) : '']),
    );
  };
  const colorAcepto = paleta['Clases de niños'].fondo;
  const colorDeclino = paleta['Petición'].fondo;
  const colorSin = isDark ? '#6B6862' : '#C9C6BF';
  const colorPreside = isDark ? '#EBCFCF' : '#8E5A5A';
  const pct = (n) => (d && d.invitaciones ? Math.round((n / d.invitaciones) * 100) : 0);
  // En tablet (2 columnas) va primero, a todo lo ancho, para que no quede un hueco a su lado
  const mayorParticipacion = d ? Math.max(1, ...d.participacion.map((p) => p.preside + p.mesa)) : 1;
  const tarjetaParticipacion = !d ? null : (
    <TarjetaResumen titulo="Participación por hermano" subtitulo="Veces que presidió o sirvió la mesa" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
      {d.participacion.length === 0 ? (
        <SinDatosResumen texto="Todavía no hay participaciones en este periodo." isDark={isDark} />
      ) : (
        <>
          {d.participacion.map((p) => (
            <View key={p.nombre} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 5 }}>
              <Text style={{ width: 130, fontSize: 13, fontWeight: '600', color: colors.textMain }} numberOfLines={1}>
                {p.nombre}
              </Text>
              <View style={{ flex: 1, height: 14 }}>
                <View style={{ width: `${((p.preside + p.mesa) / mayorParticipacion) * 100}%`, height: '100%', flexDirection: 'row', gap: 2 }}>
                  {p.preside > 0 ? <View style={{ flex: p.preside, borderRadius: 7, backgroundColor: colorPreside }} /> : null}
                  {p.mesa > 0 ? <View style={{ flex: p.mesa, borderRadius: 7, backgroundColor: paleta['Cena'].fondo }} /> : null}
                </View>
              </View>
              <Text style={{ width: 26, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.textMain }}>{p.preside + p.mesa}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
            {[
              ['Presidió', colorPreside],
              ['Sirvió la mesa', paleta['Cena'].fondo],
            ].map(([t, c]) => (
              <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: c }} />
                <Text style={{ fontSize: 11.5, color: colors.textSub }}>{t}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </TarjetaResumen>
  );
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Cena del Señor" subtitulo="Resumen" categoria="Predicaciones" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={esAdmin && datos ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, marginTop: 8 }}>
          {!esAdmin ? (
            <SinDatosResumen texto="Esta sección es solo para administradores." isDark={isDark} />
          ) : (
            <>
              <PildorasResumen opciones={opcionesPeriodo(datos ? datos.turnos.map((t) => t.fecha) : [])} valor={periodo} onCambiar={setPeriodo} categoria="Cena" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la información. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !d ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={d.domingos} etiqueta="Domingos organizados" detalle={`${d.completos} con sus 7 lugares`} categoria="Cena" isDark={isDark} />
                    <DatoResumen valor={`${d.alaPrimera}%`} etiqueta="Confirmaron a la primera" detalle="sin necesitar reemplazo" categoria="Clases de niños" isDark={isDark} />
                    <DatoResumen valor={d.manuales} etiqueta="Lugares asignados a mano" detalle="por un administrador" categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {columnas === 2 ? tarjetaParticipacion : null}
                    <TarjetaResumen titulo="Respuesta a las invitaciones" subtitulo={`De ${d.invitaciones} invitaciones enviadas`} ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.invitaciones === 0 ? (
                        <SinDatosResumen texto="Todavía no hay invitaciones en este periodo." isDark={isDark} />
                      ) : (
                        <>
                          <View style={{ flexDirection: 'row', height: 20, borderRadius: 99, overflow: 'hidden', gap: 3 }}>
                            {[
                              [d.acepto, colorAcepto],
                              [d.declino, colorDeclino],
                              [d.sinRespuesta, colorSin],
                            ]
                              .filter(([n]) => n > 0)
                              .map(([n, c], i) => (
                                <View key={i} style={{ flex: n, backgroundColor: c }} />
                              ))}
                          </View>
                          {[
                            ['Aceptó', d.acepto, colorAcepto],
                            ['Declinó', d.declino, colorDeclino],
                            ['Sin respuesta', d.sinRespuesta, colorSin],
                          ].map(([t, n, c]) => (
                            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: c, marginRight: 8 }} />
                              <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.textMain }}>{t}</Text>
                              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textMain }}>{pct(n)}%</Text>
                            </View>
                          ))}
                        </>
                      )}
                    </TarjetaResumen>
                    {columnas !== 2 ? tarjetaParticipacion : null}
                    <TarjetaResumen titulo="Más tiempo sin participar" subtitulo="Entre los hermanos que pueden presidir o servir" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.sinParticipar.length === 0 ? <SinDatosResumen texto="No hay hermanos marcados para la Cena." isDark={isDark} /> : d.sinParticipar.map((h, i) => <FilaResumen key={h.nombre + i} primera={i === 0} avatar={inicialesDe(h.nombre)} nombre={h.nombre} detalle={h.detalle} etiqueta={h.semanas === null ? 'Aún no participa' : h.semanas === 1 ? '1 semana' : `${h.semanas} semanas`} categoria="Cena" isDark={isDark} />)}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Responden poco" subtitulo="Invitaciones que vencieron sin respuesta" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.respondenPoco.length === 0 ? <SinDatosResumen texto="Todos están respondiendo." isDark={isDark} /> : d.respondenPoco.map((r, i) => <FilaResumen key={r.nombre + i} primera={i === 0} avatar={inicialesDe(r.nombre)} nombre={r.nombre} detalle={`Aceptó ${r.acepto} de ${r.total}`} etiqueta={`${r.vencidas} vencidas`} categoria="Cena" isDark={isDark} />)}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Domingos difíciles" subtitulo="Hubo que asignar lugares a mano" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.dificiles.length === 0 ? <SinDatosResumen texto="Ninguno en este periodo." isDark={isDark} /> : d.dificiles.map((x, i) => <FilaResumen key={x.fecha} primera={i === 0} avatar={String(new Date(x.fecha + 'T00:00:00').getDate())} nombre={fechaLarga(x.fecha)} detalle={x.cuantos === 1 ? '1 lugar' : `${x.cuantos} lugares`} etiqueta={x.lugares} categoria="Cena" isDark={isDark} />)}
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Barras por persona: nombre arriba (sin amontonarse), barra abajo y el total a la derecha
const BarrasPorPersona = ({ filas, leyenda, limite = 12, isDark }) => {
  const colors = getColors(isDark);
  const [todas, setTodas] = useState(false);
  const mayor = Math.max(1, ...filas.map((f) => f.total));
  const visibles = todas ? filas : filas.slice(0, limite);
  return (
    <>
      {visibles.map((f, i) => (
        <View key={f.nombre + i} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: colors.cardBorder }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '600', color: colors.textMain }}>{f.nombre}</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textMain }}>{f.total}</Text>
          </View>
          <View style={{ height: 10, marginTop: 6, borderRadius: 99, backgroundColor: colors.background, overflow: 'hidden' }}>
            <View style={{ width: `${(f.total / mayor) * 100}%`, height: '100%', flexDirection: 'row', gap: 2 }}>
              {f.partes
                .filter((p) => p.valor > 0)
                .map((p, k) => (
                  <View key={k} style={{ flex: p.valor, borderRadius: 99, backgroundColor: p.color }} />
                ))}
            </View>
          </View>
          {f.nota ? <Text style={{ fontSize: 11.5, color: colors.textSub, marginTop: 4 }}>{f.nota}</Text> : null}
        </View>
      ))}
      {filas.length > limite ? (
        <TouchableOpacity onPress={() => setTodas(!todas)} style={{ alignSelf: 'flex-start', marginTop: 8, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder }}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textSub }}>{todas ? 'Ver menos' : `Ver los ${filas.length}`}</Text>
        </TouchableOpacity>
      ) : null}
      {leyenda ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10 }}>
          {leyenda.map(([t, c]) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: c }} />
              <Text style={{ fontSize: 11.5, color: colors.textSub }}>{t}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
};

// Periodo elegido → { desde, hasta }. Un año ('2025') va del 1 de enero al 31 de diciembre
const rangoPeriodo = (periodo, hastaNormal = fechaISO(new Date())) => (/^\d{4}$/.test(periodo) ? { desde: `${periodo}-01-01`, hasta: `${periodo}-12-31` } : { desde: inicioPeriodo(periodo), hasta: hastaNormal });
// Opciones de periodo más los años anteriores que tienen datos (2025 · 2024 …)
const opcionesPeriodo = (fechas) => {
  const actual = new Date().getFullYear();
  const anios = [...new Set((fechas || []).map((f) => Number(String(f || '').slice(0, 4))).filter((a) => a && a < actual))].sort((a, b) => b - a);
  return [...PERIODOS_RESUMEN, ...anios.map((a) => ({ valor: String(a), texto: String(a) }))];
};
// Periodo de los resúmenes de clases, predicaciones y Cena
const PERIODOS_RESUMEN = [
  { valor: 'mes', texto: 'Este mes' },
  { valor: 'tres', texto: 'Últimos 3 meses' },
  { valor: 'anio', texto: 'Este año' },
];
const inicioPeriodo = (periodo) => {
  const ahora = new Date();
  return fechaISO(periodo === 'mes' ? new Date(ahora.getFullYear(), ahora.getMonth(), 1) : periodo === 'tres' ? new Date(ahora.getFullYear(), ahora.getMonth() - 2, 1) : new Date(ahora.getFullYear(), 0, 1));
};
const nombreArchivoPeriodo = (periodo) => ({ mes: 'este-mes', tres: 'ultimos-3-meses', anio: 'este-anio' })[periodo] || periodo;
const sumarDiasISO = (f, n) => {
  const d = new Date(f + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return fechaISO(d);
};

// Cuenta pedidos y coberturas de apoyo por persona (solo las solicitudes del tipo indicado)
const contarApoyos = (solicitudes, desde, hasta, esDelTipo) => {
  const lista = solicitudes.filter((s) => esDelTipo(s) && (s.fecha_referencia || String(s.creado_en || '').slice(0, 10)) >= desde && (s.fecha_referencia || String(s.creado_en || '').slice(0, 10)) <= hasta);
  const pidio = {};
  const cubrio = {};
  lista.forEach((s) => {
    const u = (s.maestro_solicitante || '').toLowerCase();
    if (u) pidio[u] = (pidio[u] || 0) + 1;
    const c = (s.maestro_suplente || '').toLowerCase();
    if (s.estado === 'Cubierta' && c) cubrio[c] = (cubrio[c] || 0) + 1;
  });
  return { lista, pidio, cubrio, cubiertas: lista.filter((s) => s.estado === 'Cubierta').length };
};
const mapaNombresDe = (maestros) => {
  const nombres = {};
  maestros.forEach((m) => {
    nombres[(m.nombre_usuario || '').toLowerCase()] = ponerMayusculas(m.nombre_completo || m.nombre_usuario);
  });
  return (u) => nombres[(u || '').toLowerCase()] || ponerMayusculas(u || '');
};
const rankingApoyos = (conteo, nombreDe) =>
  Object.entries(conteo)
    .map(([u, n]) => ({ usuario: u, nombre: nombreDe(u), n }))
    .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre));

// Cálculos del resumen de clases de niños entre dos fechas
const calcularClases = (clases, solicitudes, maestros, desde, hasta) => {
  const nombreDe = mapaNombresDe(maestros);
  const enRango = clases.filter((c) => c.fecha >= desde && c.fecha <= hasta);
  const conMaestro = enRango.filter((c) => (c.nombre_usuario || '').trim());
  const sinMaestro = enRango.length - conMaestro.length;
  const apoyos = contarApoyos(solicitudes, desde, hasta, (s) => !!s.clase_asignada_id && s.grupo_clase !== 'Predicaciones');
  const porPersona = {};
  conMaestro.forEach((c) => {
    const u = c.nombre_usuario.toLowerCase();
    porPersona[u] = porPersona[u] || { usuario: u, nombre: nombreDe(u), clases: 0, grupos: {} };
    porPersona[u].clases++;
    porPersona[u].grupos[c.grupo] = (porPersona[u].grupos[c.grupo] || 0) + 1;
  });
  [...Object.keys(apoyos.pidio), ...Object.keys(apoyos.cubrio)].forEach((u) => {
    porPersona[u] = porPersona[u] || { usuario: u, nombre: nombreDe(u), clases: 0, grupos: {} };
  });
  const personas = Object.values(porPersona)
    .map((p) => ({ ...p, pidio: apoyos.pidio[p.usuario] || 0, cubrio: apoyos.cubrio[p.usuario] || 0 }))
    .sort((a, b) => b.clases - a.clases || a.nombre.localeCompare(b.nombre));
  const porGrupo = ORDEN_GRUPOS.map((g) => ({ grupo: g, valor: enRango.filter((c) => c.grupo === g).length })).filter((x) => x.valor > 0);
  // Próximas por cubrir: sin maestro o con una solicitud de apoyo pendiente (siguientes 8 semanas)
  const hoy = fechaISO(new Date());
  const limite = sumarDiasISO(hoy, 56);
  const pendientes = new Set(solicitudes.filter((s) => s.estado === 'Pendiente' && s.clase_asignada_id).map((s) => s.clase_asignada_id));
  const porCubrir = clases
    .filter((c) => c.fecha >= hoy && c.fecha <= limite && (!(c.nombre_usuario || '').trim() || pendientes.has(c.id)))
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : ORDEN_GRUPOS.indexOf(a.grupo) - ORDEN_GRUPOS.indexOf(b.grupo)))
    .map((c) => ({ fecha: c.fecha, grupo: c.grupo, motivo: (c.nombre_usuario || '').trim() ? `${nombreDe(c.nombre_usuario)} pidió apoyo` : 'Sin maestro asignado' }));
  return { total: enRango.length, maestros: personas.filter((p) => p.clases > 0).length, sinMaestro, pedidos: apoyos.lista.length, cubiertas: apoyos.cubiertas, personas, porGrupo, porCubrir, masPiden: rankingApoyos(apoyos.pidio, nombreDe), masCubren: rankingApoyos(apoyos.cubrio, nombreDe) };
};

// Cálculos del resumen de predicaciones entre dos fechas
const calcularPredicaciones = (rol, solicitudes, maestros, desde, hasta) => {
  const nombreDe = mapaNombresDe(maestros);
  const enRango = rol.filter((r) => r.fecha >= desde && r.fecha <= hasta && (r.nombre_usuario || '').trim());
  const apoyos = contarApoyos(solicitudes, desde, hasta, (s) => s.grupo_clase === 'Predicaciones');
  const porPersona = {};
  enRango.forEach((r) => {
    const u = r.nombre_usuario.toLowerCase();
    const p = (porPersona[u] = porPersona[u] || { usuario: u, nombre: nombreDe(u), total: 0, predicaciones: 0, clases: 0, confirmadas: 0 });
    p.total++;
    if (calcularTipo(r.fecha, r.horario) === 'Predicación') p.predicaciones++;
    else p.clases++;
    if (r.estado_confirmacion === 'confirmado') p.confirmadas++;
  });
  [...Object.keys(apoyos.pidio), ...Object.keys(apoyos.cubrio)].forEach((u) => {
    porPersona[u] = porPersona[u] || { usuario: u, nombre: nombreDe(u), total: 0, predicaciones: 0, clases: 0, confirmadas: 0 };
  });
  const personas = Object.values(porPersona)
    .map((p) => ({ ...p, sinConfirmar: p.total - p.confirmadas, pidio: apoyos.pidio[p.usuario] || 0, cubrio: apoyos.cubrio[p.usuario] || 0 }))
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
  const confirmadas = enRango.filter((r) => r.estado_confirmacion === 'confirmado').length;
  // Próximas sin confirmar (siguientes 30 días)
  const hoy = fechaISO(new Date());
  const limite = sumarDiasISO(hoy, 30);
  const proximas = rol
    .filter((r) => r.fecha >= hoy && r.fecha <= limite && (r.nombre_usuario || '').trim() && r.estado_confirmacion !== 'confirmado')
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : parsearHorarioMinutos(a.horario) - parsearHorarioMinutos(b.horario)))
    .map((r) => ({ fecha: r.fecha, nombre: nombreDe(r.nombre_usuario), detalle: `${calcularTipo(r.fecha, r.horario)} • ${r.horario || ''}` }));
  return {
    total: enRango.length,
    predicaciones: enRango.filter((r) => calcularTipo(r.fecha, r.horario) === 'Predicación').length,
    pctConfirmadas: enRango.length ? Math.round((confirmadas / enRango.length) * 100) : 0,
    confirmadas,
    pedidos: apoyos.lista.length,
    cubiertas: apoyos.cubiertas,
    personas,
    proximas,
    masPiden: rankingApoyos(apoyos.pidio, nombreDe),
    masCubren: rankingApoyos(apoyos.cubrio, nombreDe),
    menosConfirman: personas.filter((p) => p.sinConfirmar > 0).sort((a, b) => b.sinConfirmar - a.sinConfirmar || a.nombre.localeCompare(b.nombre)),
  };
};

// Lista corta con "y N más"
const ListaResumen = ({ lista, vacia, armar, isDark }) => {
  const colors = getColors(isDark);
  if (lista.length === 0) return <SinDatosResumen texto={vacia} isDark={isDark} />;
  return (
    <>
      {lista.slice(0, 8).map(armar)}
      {lista.length > 8 ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 6 }}>y {lista.length - 8} más</Text> : null}
    </>
  );
};

function ResumenClasesScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [periodo, setPeriodo] = useState('mes');
  useEffect(() => {
    Promise.all([traerTodo(() => supabase.from('clases_asignadas').select('id, fecha, grupo, nombre_usuario').order('fecha', { ascending: true }).order('id', { ascending: true })), traerTodo(() => supabase.from('solicitudes_sustitucion').select('id, maestro_solicitante, maestro_suplente, estado, grupo_clase, fecha_referencia, clase_asignada_id, creado_en').order('id', { ascending: true })), supabase.from('maestros').select('nombre_usuario, nombre_completo')])
      .then(([clases, solicitudes, { data }]) => setDatos({ clases, solicitudes, maestros: data || [] }))
      .catch(() => setError(true));
  }, []);
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const hoy = fechaISO(new Date());
  const { desde, hasta } = rangoPeriodo(periodo);
  const d = datos ? calcularClases(datos.clases, datos.solicitudes, datos.maestros, desde, hasta) : null;
  const colorClase = paleta['Clases de niños'].fondo;
  const descargar = () => {
    if (!d) return;
    descargarTablaCSV(
      `resumen-clases_${nombreArchivoPeriodo(periodo)}_${hoy}.csv`,
      ['Maestro', 'Usuario', 'Clases', 'Grupos', 'Pidió apoyo', 'Cubrió a otros'],
      d.personas.map((p) => [
        p.nombre,
        p.usuario,
        p.clases,
        Object.entries(p.grupos)
          .map(([g, n]) => `${g} (${n})`)
          .join(', '),
        p.pidio,
        p.cubrio,
      ]),
    );
  };
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Clases" subtitulo="Clases de niños" categoria="Clases de niños" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={esAdmin && d ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, marginTop: 8 }}>
          {!esAdmin ? (
            <SinDatosResumen texto="Esta sección es solo para administradores." isDark={isDark} />
          ) : (
            <>
              <PildorasResumen opciones={opcionesPeriodo(datos ? datos.clases.map((c) => c.fecha) : [])} valor={periodo} onCambiar={setPeriodo} categoria="Clases de niños" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la información. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !d ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={d.total} etiqueta="Clases" detalle={`${d.maestros} maestros las dieron`} categoria="Clases de niños" isDark={isDark} />
                    <DatoResumen valor={d.pedidos} etiqueta="Pidieron apoyo" detalle={d.cubiertas === 1 ? '1 se cubrió' : `${d.cubiertas} se cubrieron`} categoria="Calendario" isDark={isDark} />
                    <DatoResumen valor={d.sinMaestro} etiqueta="Sin maestro" detalle="clases sin asignar" categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo="Clases por maestro" subtitulo="Cuántas clases dio cada quien en el periodo" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
                      {d.personas.filter((p) => p.clases > 0).length === 0 ? <SinDatosResumen texto="Todavía no hay clases en este periodo." isDark={isDark} /> : <BarrasPorPersona isDark={isDark} filas={d.personas.filter((p) => p.clases > 0).map((p) => ({ nombre: p.nombre, total: p.clases, partes: [{ valor: p.clases, color: colorClase }], nota: [Object.keys(p.grupos).join(', '), p.pidio ? `pidió apoyo ${p.pidio}` : '', p.cubrio ? `cubrió ${p.cubrio}` : ''].filter(Boolean).join(' · ') }))} />}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Clases por grupo" subtitulo="En el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.porGrupo.length === 0 ? (
                        <SinDatosResumen texto="Sin clases en este periodo." isDark={isDark} />
                      ) : (
                        d.porGrupo.map((g) => {
                          const mayor = Math.max(...d.porGrupo.map((x) => x.valor), 1);
                          return (
                            <View key={g.grupo} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
                              <Text style={{ width: 118, fontSize: 13, fontWeight: '600', color: colors.textMain }}>{g.grupo}</Text>
                              <View style={{ flex: 1, height: 12, borderRadius: 99, backgroundColor: colors.background, overflow: 'hidden' }}>
                                <View style={{ width: `${(g.valor / mayor) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: (paleta[g.grupo] || paleta['Niños']).fondo }} />
                              </View>
                              <Text style={{ width: 30, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.textMain }}>{g.valor}</Text>
                            </View>
                          );
                        })
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Próximas por cubrir" subtitulo="Sin maestro o con apoyo pendiente (8 semanas)" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.porCubrir} vacia="Todo está cubierto." isDark={isDark} armar={(x, i) => <FilaResumen key={x.fecha + x.grupo + i} primera={i === 0} avatar={String(new Date(x.fecha + 'T00:00:00').getDate())} nombre={x.grupo} detalle={x.motivo} etiqueta={fechaCorta(x.fecha)} categoria={x.grupo} isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Más piden apoyo" subtitulo="Solicitudes en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.masPiden} vacia="Nadie pidió apoyo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 vez' : `${x.n} veces`} categoria="Clases de niños" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Más cubren a otros" subtitulo="Apoyos aceptados en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.masCubren} vacia="Nadie ha cubierto en este periodo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 vez' : `${x.n} veces`} categoria="Clases de niños" isDark={isDark} />} />
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ResumenPredicacionesScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const paleta = PALETA_MENU[isDark ? 'oscuro' : 'claro'];
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [periodo, setPeriodo] = useState('mes');
  useEffect(() => {
    Promise.all([traerTodo(() => supabase.from('programa_servicios').select('id, fecha, horario, nombre_usuario, estado_confirmacion').order('fecha', { ascending: true }).order('id', { ascending: true })), traerTodo(() => supabase.from('solicitudes_sustitucion').select('id, maestro_solicitante, maestro_suplente, estado, grupo_clase, fecha_referencia, clase_asignada_id, creado_en').eq('grupo_clase', 'Predicaciones').order('id', { ascending: true })), supabase.from('maestros').select('nombre_usuario, nombre_completo')])
      .then(([rol, solicitudes, { data }]) => setDatos({ rol, solicitudes, maestros: data || [] }))
      .catch(() => setError(true));
  }, []);
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const hoy = fechaISO(new Date());
  const { desde, hasta } = rangoPeriodo(periodo);
  const d = datos ? calcularPredicaciones(datos.rol, datos.solicitudes, datos.maestros, desde, hasta) : null;
  const colorConfirmada = paleta['Predicaciones'].fondo;
  const colorSin = isDark ? '#6B6862' : '#C9C6BF';
  const descargar = () => {
    if (!d) return;
    descargarTablaCSV(
      `resumen-predicaciones_${nombreArchivoPeriodo(periodo)}_${hoy}.csv`,
      ['Hermano', 'Usuario', 'Fechas en el rol', 'Predicaciones', 'Clases', 'Confirmadas', 'Sin confirmar', 'Pidió apoyo', 'Cubrió a otros'],
      d.personas.map((p) => [p.nombre, p.usuario, p.total, p.predicaciones, p.clases, p.confirmadas, p.sinConfirmar, p.pidio, p.cubrio]),
    );
  };
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Predicaciones" subtitulo="Resumen del rol" categoria="Predicaciones" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={esAdmin && d ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, marginTop: 8 }}>
          {!esAdmin ? (
            <SinDatosResumen texto="Esta sección es solo para administradores." isDark={isDark} />
          ) : (
            <>
              <PildorasResumen opciones={opcionesPeriodo(datos ? datos.rol.map((r) => r.fecha) : [])} valor={periodo} onCambiar={setPeriodo} categoria="Predicaciones" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la información. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !d ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={d.total} etiqueta="Fechas en el rol" detalle={`${d.predicaciones} predicaciones`} categoria="Predicaciones" isDark={isDark} />
                    <DatoResumen valor={`${d.pctConfirmadas}%`} etiqueta="Confirmadas" detalle={`${d.confirmadas} en la app`} categoria="Clases de niños" isDark={isDark} />
                    <DatoResumen valor={d.pedidos} etiqueta="Pidieron apoyo" detalle={d.cubiertas === 1 ? '1 se cubrió' : `${d.cubiertas} se cubrieron`} categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo="Fechas por hermano" subtitulo="Predicaciones y clases del rol en el periodo" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
                      {d.personas.filter((p) => p.total > 0).length === 0 ? (
                        <SinDatosResumen texto="Todavía no hay fechas en este periodo." isDark={isDark} />
                      ) : (
                        <BarrasPorPersona
                          isDark={isDark}
                          leyenda={[
                            ['Confirmó', colorConfirmada],
                            ['Sin confirmar', colorSin],
                          ]}
                          filas={d.personas
                            .filter((p) => p.total > 0)
                            .map((p) => ({
                              nombre: p.nombre,
                              total: p.total,
                              partes: [
                                { valor: p.confirmadas, color: colorConfirmada },
                                { valor: p.sinConfirmar, color: colorSin },
                              ],
                              nota: [p.predicaciones ? `${p.predicaciones} ${p.predicaciones === 1 ? 'predicación' : 'predicaciones'}` : '', p.clases ? `${p.clases} clase${p.clases === 1 ? '' : 's'}` : '', p.pidio ? `pidió apoyo ${p.pidio}` : '', p.cubrio ? `cubrió ${p.cubrio}` : ''].filter(Boolean).join(' · '),
                            }))}
                        />
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Próximas sin confirmar" subtitulo="Siguientes 30 días" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.proximas} vacia="Todas están confirmadas." isDark={isDark} armar={(x, i) => <FilaResumen key={x.fecha + x.nombre + i} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} detalle={x.detalle} etiqueta={fechaCorta(x.fecha)} categoria="Predicaciones" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Confirman poco" subtitulo="Fechas que pasaron sin confirmar" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.menosConfirman} vacia="Todos confirmaron." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} detalle={`Confirmó ${x.confirmadas} de ${x.total}`} etiqueta={`${x.sinConfirmar} sin confirmar`} categoria="Predicaciones" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Más piden apoyo" subtitulo="Solicitudes en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.masPiden} vacia="Nadie pidió apoyo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 vez' : `${x.n} veces`} categoria="Predicaciones" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Más cubren a otros" subtitulo="Apoyos aceptados en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.masCubren} vacia="Nadie ha cubierto en este periodo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 vez' : `${x.n} veces`} categoria="Predicaciones" isDark={isDark} />} />
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Cálculos del resumen del anexo entre dos fechas
const calcularAnexo = (rol, solicitudes, maestros, desde, hasta) => {
  const nombreDe = mapaNombresDe(maestros);
  const enRango = rol.filter((r) => r.fecha >= desde && r.fecha <= hasta);
  const conHermano = enRango.filter((r) => (r.nombre_usuario || '').trim());
  const invitadas = enRango.filter((r) => !(r.nombre_usuario || '').trim());
  const esSab = (r) => new Date(r.fecha + 'T00:00:00').getDay() === 6;
  const apoyos = contarApoyos(solicitudes, desde, hasta, (s) => s.grupo_clase === 'Anexo');
  const porPersona = {};
  const nueva = (u) => ({ usuario: u, nombre: nombreDe(u), total: 0, 'Pesquería': 0, 'San Nicolás': 0, sabados: 0, domingos: 0, confirmadas: 0 });
  conHermano.forEach((r) => {
    const u = r.nombre_usuario.toLowerCase();
    const p = (porPersona[u] = porPersona[u] || nueva(u));
    p.total++;
    p[r.lugar]++;
    if (esSab(r)) p.sabados++;
    else p.domingos++;
    if (r.estado_confirmacion === 'confirmado') p.confirmadas++;
  });
  [...Object.keys(apoyos.pidio), ...Object.keys(apoyos.cubrio)].forEach((u) => {
    porPersona[u] = porPersona[u] || nueva(u);
  });
  const personas = Object.values(porPersona)
    .map((p) => ({ ...p, sinConfirmar: p.total - p.confirmadas, pidio: apoyos.pidio[p.usuario] || 0, cubrio: apoyos.cubrio[p.usuario] || 0 }))
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
  // Invitados: cuántas fechas dio cada uno
  const porInvitado = {};
  invitadas.forEach((r) => {
    const n = (r.invitado || 'Invitado').trim();
    porInvitado[n] = (porInvitado[n] || 0) + 1;
  });
  const invitados = Object.entries(porInvitado)
    .map(([nombre, n]) => ({ nombre, n }))
    .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre));
  // Por lugar (sábados y domingos) y por mes
  const porLugar = LUGARES_ANEXO.map((l) => ({ lugar: l, sabados: enRango.filter((r) => r.lugar === l && esSab(r)).length, domingos: enRango.filter((r) => r.lugar === l && !esSab(r)).length }));
  const meses = [...new Set(enRango.map((r) => r.fecha.slice(0, 7)))].sort();
  const porMes = meses.map((m) => ({ mes: m, valores: LUGARES_ANEXO.map((l) => ({ lugar: l, valor: enRango.filter((r) => r.fecha.slice(0, 7) === m && r.lugar === l).length })) }));
  const confirmadas = conHermano.filter((r) => r.estado_confirmacion === 'confirmado').length;
  // Próximas sin confirmar (siguientes 30 días)
  const hoy = fechaISO(new Date());
  const limite = sumarDiasISO(hoy, 30);
  const proximas = rol
    .filter((r) => r.fecha >= hoy && r.fecha <= limite && (r.nombre_usuario || '').trim() && r.estado_confirmacion !== 'confirmado')
    .sort((a, b) => (a.fecha !== b.fecha ? a.fecha.localeCompare(b.fecha) : LUGARES_ANEXO.indexOf(a.lugar) - LUGARES_ANEXO.indexOf(b.lugar)))
    .map((r) => ({ fecha: r.fecha, nombre: nombreDe(r.nombre_usuario), detalle: `${r.lugar} • ${horaAnexo(r.fecha, r.lugar)}` }));
  return {
    total: enRango.length,
    hermanos: personas.filter((p) => p.total > 0).length,
    invitadas: invitadas.length,
    pctConfirmadas: conHermano.length ? Math.round((confirmadas / conHermano.length) * 100) : 0,
    confirmadas,
    pedidos: apoyos.lista.length,
    cubiertas: apoyos.cubiertas,
    personas,
    invitados,
    porLugar,
    porMes,
    proximas,
    masPiden: rankingApoyos(apoyos.pidio, nombreDe),
    masCubren: rankingApoyos(apoyos.cubrio, nombreDe),
    menosConfirman: personas.filter((p) => p.sinConfirmar > 0 && p.total > 0).sort((a, b) => b.sinConfirmar - a.sinConfirmar || a.nombre.localeCompare(b.nombre)),
  };
};

function ResumenAnexoScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const tono = isDark ? 'oscuro' : 'claro';
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(false);
  const [periodo, setPeriodo] = useState('mes');
  const permitido = puedeArea('anexo');
  useEffect(() => {
    if (!permitido) return;
    Promise.all([traerTodo(() => supabase.from('anexo_rol').select('id, fecha, lugar, nombre_usuario, invitado, estado_confirmacion').order('fecha', { ascending: true }).order('id', { ascending: true })), traerTodo(() => supabase.from('solicitudes_sustitucion').select('id, maestro_solicitante, maestro_suplente, estado, grupo_clase, fecha_referencia, creado_en').eq('grupo_clase', 'Anexo').order('id', { ascending: true })), supabase.rpc('nombres_publicos')])
      .then(([rol, solicitudes, { data }]) => setDatos({ rol, solicitudes, maestros: data || [] }))
      .catch(() => setError(true));
  }, []);
  const hoy = fechaISO(new Date());
  const { desde, hasta } = rangoPeriodo(periodo);
  const d = datos ? calcularAnexo(datos.rol, datos.solicitudes, datos.maestros, desde, hasta) : null;
  const colorLugar = (l) => COLOR_LUGAR_ANEXO[tono][l].fondo;
  const descargar = () => {
    if (!d) return;
    descargarTablaCSV(
      `resumen-anexo_${nombreArchivoPeriodo(periodo)}_${hoy}.csv`,
      ['Hermano', 'Usuario', 'Fechas', 'Pesquería', 'San Nicolás', 'Sábados', 'Domingos', 'Confirmadas', 'Sin confirmar', 'Pidió apoyo', 'Cubrió a otros'],
      [...d.personas.map((p) => [p.nombre, p.usuario, p.total, p['Pesquería'], p['San Nicolás'], p.sabados, p.domingos, p.confirmadas, p.sinConfirmar, p.pidio, p.cubrio]), ...d.invitados.map((x) => [`Invitado: ${x.nombre}`, '', x.n, '', '', '', '', '', '', '', ''])],
    );
  };
  const leyendaLugares = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
      {LUGARES_ANEXO.map((l) => (
        <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: colorLugar(l) }} />
          <Text style={{ fontSize: 11.5, color: colors.textSub }}>{l}</Text>
        </View>
      ))}
    </View>
  );
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Anexo" subtitulo="Resumen del rol" categoria="Anexo" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={permitido && d ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, marginTop: 8 }}>
          {!permitido ? (
            <SinDatosResumen texto="Esta sección es solo para el encargado del anexo." isDark={isDark} />
          ) : (
            <>
              <PildorasResumen opciones={opcionesPeriodo(datos ? datos.rol.map((r) => r.fecha) : [])} valor={periodo} onCambiar={setPeriodo} categoria="Anexo" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la información. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !d ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={d.total} etiqueta="Clases en el anexo" detalle={`${d.hermanos} hermanos${d.invitadas ? ` y ${d.invitadas} de invitados` : ''}`} categoria="Anexo" isDark={isDark} />
                    <DatoResumen valor={`${d.pctConfirmadas}%`} etiqueta="Confirmadas" detalle={`${d.confirmadas} en la app`} categoria="Clases de niños" isDark={isDark} />
                    <DatoResumen valor={d.pedidos} etiqueta="Pidieron apoyo" detalle={d.cubiertas === 1 ? '1 se cubrió' : `${d.cubiertas} se cubrieron`} categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo="Clases por hermano" subtitulo="Fechas del rol en el periodo, por lugar" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
                      {d.personas.filter((p) => p.total > 0).length === 0 ? (
                        <SinDatosResumen texto="Todavía no hay fechas en este periodo." isDark={isDark} />
                      ) : (
                        <BarrasPorPersona
                          isDark={isDark}
                          leyenda={LUGARES_ANEXO.map((l) => [l, colorLugar(l)])}
                          filas={d.personas
                            .filter((p) => p.total > 0)
                            .map((p) => ({
                              nombre: p.nombre,
                              total: p.total,
                              partes: LUGARES_ANEXO.map((l) => ({ valor: p[l], color: colorLugar(l) })),
                              nota: [p.sabados ? `${p.sabados} sáb` : '', p.domingos ? `${p.domingos} dom` : '', p.sinConfirmar ? `${p.sinConfirmar} sin confirmar` : '', p.pidio ? `pidió apoyo ${p.pidio}` : '', p.cubrio ? `cubrió ${p.cubrio}` : ''].filter(Boolean).join(' · '),
                            }))}
                        />
                      )}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Por lugar y mes" subtitulo="Sábados y domingos en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      {d.total === 0 ? (
                        <SinDatosResumen texto="Sin fechas en este periodo." isDark={isDark} />
                      ) : (
                        d.porLugar.map((x) => {
                          const c = COLOR_LUGAR_ANEXO[tono][x.lugar];
                          return (
                            <View key={x.lugar} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 7 }}>
                              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.fondo, alignItems: 'center', justifyContent: 'center' }}>
                                <Text style={{ fontSize: 19, fontWeight: '800', color: c.texto }}>{x.sabados + x.domingos}</Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textMain }}>{x.lugar}</Text>
                                <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>
                                  {x.sabados} sábados · {x.domingos} domingos
                                </Text>
                              </View>
                            </View>
                          );
                        })
                      )}
                      {d.porMes.length > 0 ? (
                        <>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMain, marginTop: 16, marginBottom: 4 }}>Clases de cada mes</Text>
                          <BarrasApiladas columnas={d.porMes.map((m) => ({ etiqueta: MESES_CORTOS[Number(m.mes.slice(5, 7)) - 1], valores: m.valores.map((v) => ({ valor: v.valor, color: colorLugar(v.lugar) })) }))} isDark={isDark} />
                          {leyendaLugares}
                        </>
                      ) : null}
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Próximas sin confirmar" subtitulo="Siguientes 30 días" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.proximas} vacia="Todas están confirmadas." isDark={isDark} armar={(x, i) => <FilaResumen key={x.fecha + x.nombre + i} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} detalle={x.detalle} etiqueta={fechaCorta(x.fecha)} categoria="Anexo" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Confirman poco" subtitulo="Fechas que pasaron sin confirmar" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.menosConfirman} vacia="Todos confirmaron." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} detalle={`Confirmó ${x.confirmadas} de ${x.total}`} etiqueta={`${x.sinConfirmar} sin confirmar`} categoria="Anexo" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Invitados" subtitulo="Fechas que dieron hermanos sin cuenta" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.invitados} vacia="No hubo invitados en este periodo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.nombre} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 fecha' : `${x.n} fechas`} categoria="Anexo" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Más piden apoyo" subtitulo="Solicitudes en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.masPiden} vacia="Nadie pidió apoyo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 vez' : `${x.n} veces`} categoria="Anexo" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Más cubren a otros" subtitulo="Apoyos aceptados en el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={d.masCubren} vacia="Nadie ha cubierto en este periodo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.usuario} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 vez' : `${x.n} veces`} categoria="Anexo" isDark={isDark} />} />
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// BAUTISMOS (solo administradores): registrar, corregir y ver la lista por año
// ==========================================
const claveBautismo = (t) => sinAcentos(String(t || '')).toLowerCase().replace(/\s+/g, ' ').trim();
const fechaBautismo = (f) => {
  const d = new Date(f + 'T00:00:00');
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
};
const LUGARES_BAUTISMO = ['Iglesia', 'Anexo Pesquería', 'Anexo San Nicolás'];
const RegistroBautismos = ({ isDark }) => {
  const colors = getColors(isDark);
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Bautismos'];
  const [lista, setLista] = useState(null);
  const [hermanos, setHermanos] = useState([]);
  const [nombre, setNombre] = useState('');
  const [fecha, setFecha] = useState(fechaISO(new Date()));
  const [bautizo, setBautizo] = useState('');
  const [lugar, setLugar] = useState('Iglesia');
  const [otroLugar, setOtroLugar] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const puedeBorrar = rolUsuarioActivoGlobal === 'administrador';
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [alerta, setAlerta] = useState({ visible: false, titulo: '', mensaje: '' });
  const cerrarAlerta = () => setAlerta((a) => ({ ...a, visible: false }));
  const avisar = (titulo, mensaje) => setAlerta({ visible: true, titulo, mensaje, onConfirmar: cerrarAlerta, isDark });
  const cargar = async () => {
    try {
      setLista(await traerTodo(() => supabase.from('bautismos').select('id, nombre_completo, fecha, bautizo, lugar, observaciones, registrado_por, creado_en, editado_por, editado_en').order('fecha', { ascending: false }).order('id', { ascending: false })));
    } catch (e) {
      setLista([]);
      avisar('Error', 'No se pudo cargar la lista de bautismos.');
    }
  };
  useEffect(() => {
    cargar();
    supabase.rpc('nombres_publicos').then(({ data }) => setHermanos(data || []));
  }, []);
  const nombreDe = (u) => {
    const h = hermanos.find((x) => (x.nombre_usuario || '').toLowerCase() === (u || '').toLowerCase());
    return ponerMayusculas((h && h.nombre_completo) || u || '');
  };
  const limpiar = () => {
    setNombre('');
    setFecha(fechaISO(new Date()));
    setBautizo('');
    setLugar('Iglesia');
    setOtroLugar('');
    setObservaciones('');
    setEditando(null);
  };
  const guardar = async (aunAsi = false) => {
    const limpio = nombre.replace(/\s+/g, ' ').trim();
    if (!limpio || !fecha) return avisar('Faltan datos', 'Escribe el nombre completo y elige la fecha.');
    if (!nombreValido(limpio) || (bautizo.trim() && !nombreValido(bautizo))) return avisar('Revisa el nombre', AVISO_NOMBRE);
    const iguales = (lista || []).filter((b) => b.id !== (editando && editando.id) && claveBautismo(b.nombre_completo) === claveBautismo(limpio));
    const mismoDia = iguales.find((b) => b.fecha === fecha);
    if (mismoDia) return avisar('Ya está registrado', `${mismoDia.nombre_completo} ya tiene su bautismo registrado el ${fechaBautismo(mismoDia.fecha)}.`);
    // Mismo nombre en otra fecha: puede ser otra persona, se pregunta antes de guardar
    if (iguales.length && !aunAsi)
      return setAlerta({
        visible: true,
        titulo: 'Nombre ya registrado',
        mensaje: `Ya hay un bautismo de ${iguales[0].nombre_completo} el ${fechaBautismo(iguales[0].fecha)}. ¿Es otra persona con el mismo nombre?`,
        textoConfirmar: 'Sí, registrar',
        textoCancelar: 'Cancelar',
        onCancelar: cerrarAlerta,
        onConfirmar: () => {
          cerrarAlerta();
          guardar(true);
        },
        isDark,
      });
    setGuardando(true);
    const lugarFinal = lugar === 'Otro' ? otroLugar.replace(/\s+/g, ' ').trim() : lugar;
    if (lugar === 'Otro' && !lugarFinal) return avisar('Falta el lugar', 'Escribe dónde fue el bautismo.');
    const datos = { nombre_completo: ponerMayusculas(limpio), fecha, bautizo: bautizo.trim() || null, lugar: lugarFinal || null, observaciones: observaciones.trim() || null };
    const { error } = editando ? await supabase.from('bautismos').update(datos).eq('id', editando.id) : await supabase.from('bautismos').insert([datos]);
    setGuardando(false);
    if (error) return avisar('No se pudo guardar', error.code === '23505' ? 'Esa persona ya tiene su bautismo registrado en esa fecha.' : error.message);
    mostrarMensaje(`${editando ? 'Cambios guardados' : 'Bautismo registrado'}: ${datos.nombre_completo}`);
    limpiar();
    cargar();
  };
  const borrar = (b) =>
    setAlerta({
      visible: true,
      titulo: 'Borrar registro',
      mensaje: `¿Borrar el bautismo de ${b.nombre_completo} (${fechaBautismo(b.fecha)})?`,
      textoConfirmar: 'Borrar',
      textoCancelar: 'Cancelar',
      onCancelar: cerrarAlerta,
      onConfirmar: async () => {
        cerrarAlerta();
        const { error } = await supabase.from('bautismos').delete().eq('id', b.id);
        if (error) return avisar('Error', error.message);
        if (editando && editando.id === b.id) limpiar();
        cargar();
      },
      isDark,
    });
  const editar = (b) => {
    setEditando(b);
    setNombre(b.nombre_completo);
    setFecha(b.fecha);
    setBautizo(b.bautizo || '');
    const conocido = LUGARES_BAUTISMO.includes(b.lugar || '');
    setLugar(!b.lugar ? '' : conocido ? b.lugar : 'Otro');
    setOtroLugar(b.lugar && !conocido ? b.lugar : '');
    setObservaciones(b.observaciones || '');
  };
  // Sugerencias para «Quién lo bautizó»: hermanos de la app (se puede escribir cualquier nombre)
  const sugerencias = claveBautismo(bautizo).length >= 2 ? hermanos.filter((h) => claveBautismo(h.nombre_completo).includes(claveBautismo(bautizo)) && claveBautismo(h.nombre_completo) !== claveBautismo(bautizo)).slice(0, 5) : [];
  const filtrados = (lista || []).filter((b) => !busqueda.trim() || claveBautismo(b.nombre_completo).includes(claveBautismo(busqueda)) || claveBautismo(b.bautizo).includes(claveBautismo(busqueda)));
  const anios = [...new Set(filtrados.map((b) => b.fecha.slice(0, 4)))];
  const campo = { height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.inputBg, paddingHorizontal: 14, fontSize: 15, color: colors.inputText };
  const etiqueta = (t) => <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textSub, marginBottom: 6, marginTop: 12 }}>{t}</Text>;
  return (
    <View>
      <View style={{ backgroundColor: colors.cardBg, borderWidth: 1, borderColor: editando ? p.fondo : colors.cardBorder, borderRadius: 24, padding: 16 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textMain }}>{editando ? 'Corregir registro' : 'Nuevo bautismo'}</Text>
        {etiqueta('Nombre completo')}
        <TextInput value={nombre} onChangeText={setNombre} placeholder="Nombre y apellidos" placeholderTextColor={colors.textSub} style={campo} autoCapitalize="words" />
        {etiqueta('Fecha del bautismo')}
        <CampoFechaHora tipo="date" valor={fecha} onCambiar={setFecha} isDark={isDark} etiqueta="Fecha del bautismo" conAnios categoria="Bautismos" />
        {etiqueta('Quién lo bautizó')}
        <TextInput value={bautizo} onChangeText={setBautizo} placeholder="Nombre de quien bautizó" placeholderTextColor={colors.textSub} style={campo} autoCapitalize="words" />
        {sugerencias.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {sugerencias.map((h) => (
              <TouchableOpacity key={h.nombre_usuario} onPress={() => setBautizo(ponerMayusculas(h.nombre_completo))} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.cardBorder }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textMain }}>{ponerMayusculas(h.nombre_completo)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
        {etiqueta('Lugar')}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[...LUGARES_BAUTISMO, 'Otro'].map((l) => (
            <TouchableOpacity key={l} onPress={() => setLugar(l)} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: lugar === l ? p.fondo : colors.cardBorder, backgroundColor: lugar === l ? p.fondo : 'transparent' }}>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: lugar === l ? p.texto : colors.textMain }}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {lugar === 'Otro' ? <TextInput value={otroLugar} onChangeText={setOtroLugar} placeholder="¿Dónde fue?" placeholderTextColor={colors.textSub} style={[campo, { marginTop: 8 }]} /> : null}
        {etiqueta('Observaciones (opcional)')}
        <TextInput value={observaciones} onChangeText={setObservaciones} placeholder="Algún dato extra" placeholderTextColor={colors.textSub} style={[campo, { height: 80, paddingTop: 12, textAlignVertical: 'top' }]} multiline />
        <Text style={{ fontSize: 12, color: colors.textSub, marginTop: 10 }}>{editando ? `Registró: ${nombreDe(editando.registrado_por)}` : `Registra: ${nombreDe(usuarioActivoGlobal)}`}</Text>
        <TouchableOpacity onPress={() => guardar()} disabled={guardando} style={{ height: 50, borderRadius: 999, backgroundColor: p.fondo, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 14, opacity: guardando ? 0.7 : 1 }}>
          {guardando ? <ActivityIndicator color={p.texto} /> : <Feather name={editando ? 'check' : 'plus'} size={17} color={p.texto} />}
          <Text style={{ fontSize: 15, fontWeight: '800', color: p.texto }}>{editando ? 'Guardar cambios' : 'Registrar bautismo'}</Text>
        </TouchableOpacity>
        {editando ? (
          <TouchableOpacity onPress={limpiar} style={{ height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSub }}>Cancelar</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1.2, color: colors.textMain }}>REGISTRADOS</Text>
        <Text style={{ fontSize: 12.5, color: colors.textSub }}>{lista ? (lista.length === 1 ? '1 bautismo' : `${lista.length} bautismos`) : ''}</Text>
      </View>
      {lista && lista.length > 5 ? <TextInput value={busqueda} onChangeText={setBusqueda} placeholder="Buscar por nombre" placeholderTextColor={colors.textSub} style={[campo, { marginBottom: 6 }]} /> : null}
      {!lista ? <ActivityIndicator color={colors.textSub} style={{ marginTop: 16 }} /> : null}
      {lista && filtrados.length === 0 ? <Text style={{ fontSize: 13, color: colors.textSub, paddingVertical: 10 }}>{lista.length ? 'Nadie con ese nombre.' : 'Todavía no hay bautismos registrados.'}</Text> : null}
      {anios.map((a) => {
        const delAnio = filtrados.filter((b) => b.fecha.slice(0, 4) === a);
        return (
          <View key={a} style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: p.fondo }}>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: p.texto }}>{a}</Text>
              </View>
              <Text style={{ fontSize: 12, color: colors.textSub }}>{delAnio.length === 1 ? '1 bautismo' : `${delAnio.length} bautismos`}</Text>
            </View>
            {delAnio.map((b) => (
              <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.cardBorder }}>
                <View style={{ width: 46, alignItems: 'center' }}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: colors.textMain }}>{Number(b.fecha.slice(8, 10))}</Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSub }}>{MESES_CORTOS[Number(b.fecha.slice(5, 7)) - 1].toLowerCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: colors.textMain }}>{b.nombre_completo}</Text>
                  <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2 }}>
                    {b.bautizo ? `Bautizó: ${b.bautizo}` : 'Sin dato de quién bautizó'}{b.lugar ? ` · ${b.lugar}` : ''} · Registró: {nombreDe(b.registrado_por)}
                  </Text>
                  {b.observaciones ? <Text style={{ fontSize: 12.5, color: colors.textSub, marginTop: 2, fontStyle: 'italic' }}>{b.observaciones}</Text> : null}
                </View>
                <TouchableOpacity onPress={() => editar(b)} style={{ padding: 8 }} accessibilityLabel="Corregir">
                  <Feather name="edit-2" size={16} color={colors.textSub} />
                </TouchableOpacity>
                {puedeBorrar ? (
                  <TouchableOpacity onPress={() => borrar(b)} style={{ padding: 8 }} accessibilityLabel="Borrar">
                    <Feather name="trash-2" size={16} color="#C97A7A" />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </View>
        );
      })}
      <AlertaPersonalizada {...alerta} />
    </View>
  );
};

// Resumen de bautismos: cuántos por periodo y por mes, quién bautizó, y Excel
function ResumenBautismosScreen({ navigation }) {
  const { isDark } = useContext(ThemeContext);
  const colors = getColors(isDark);
  const columnas = useColumnas();
  const p = PALETA_MENU[isDark ? 'oscuro' : 'claro']['Bautismos'];
  const esAdmin = rolUsuarioActivoGlobal === 'administrador';
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState(false);
  const [periodo, setPeriodo] = useState('anio');
  const [mapaNombres, setMapaNombres] = useState({});
  useEffect(() => {
    if (!puedeArea('anexo')) return;
    cargarMapaNombres().then(setMapaNombres);
    traerTodo(() => supabase.from('bautismos').select('id, nombre_completo, fecha, bautizo, lugar, observaciones, registrado_por, creado_en').order('fecha', { ascending: true }).order('id', { ascending: true }))
      .then(setFilas)
      .catch(() => setError(true));
  }, []);
  const hoy = fechaISO(new Date());
  const { desde, hasta } = rangoPeriodo(periodo);
  const delPeriodo = (filas || []).filter((b) => b.fecha >= desde && b.fecha <= hasta);
  const anioActual = String(new Date().getFullYear());
  const esteAnio = (filas || []).filter((b) => b.fecha.slice(0, 4) === anioActual).length;
  // Gráfica: los 12 meses del año elegido (o del año actual)
  const anioGrafica = /^\d{4}$/.test(periodo) ? periodo : anioActual;
  const porMes = MESES_CORTOS.map((m, i) => ({ etiqueta: m, valores: [{ valor: (filas || []).filter((b) => b.fecha.slice(0, 7) === `${anioGrafica}-${String(i + 1).padStart(2, '0')}`).length, color: p.fondo }] }));
  const conteo = {};
  delPeriodo.forEach((b) => {
    const n = b.bautizo || 'Sin dato';
    conteo[n] = (conteo[n] || 0) + 1;
  });
  const quienes = Object.entries(conteo)
    .map(([nombre, n]) => ({ nombre, n }))
    .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre));
  const registro = (u) => ponerMayusculas(mapaNombres[(u || '').toLowerCase()] || u || '');
  const descargar = () =>
    descargarTablaCSV(
      `bautismos_${nombreArchivoPeriodo(periodo)}_${hoy}.csv`,
      ['Nombre completo', 'Fecha del bautismo', 'Quién lo bautizó', 'Lugar', 'Observaciones', 'Quién lo registró', 'Registrado el'],
      delPeriodo.map((b) => [b.nombre_completo, b.fecha, b.bautizo || '', b.lugar || '', b.observaciones || '', registro(b.registrado_por), fechaISO(new Date(b.creado_en))]),
    );
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center' }]}>
      <EncabezadoResumen titulo="Bautismos" subtitulo="Resumen de bautismos" categoria="Bautismos" navigation={navigation} isDark={isDark} columnas={columnas} onDescargar={esAdmin && filas ? descargar : null} />
      <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
        <View style={{ width: '95%', maxWidth: columnas >= 2 ? 1100 : 850, marginTop: 8 }}>
          {!puedeArea('anexo') ? (
            <SinDatosResumen texto="Esta sección es solo para administradores y encargados del anexo." isDark={isDark} />
          ) : (
            <>
              <PildorasResumen opciones={opcionesPeriodo((filas || []).map((b) => b.fecha))} valor={periodo} onCambiar={setPeriodo} categoria="Bautismos" isDark={isDark} />
              {error ? (
                <SinDatosResumen texto="No se pudo cargar la información. Revisa tu conexión e intenta de nuevo." isDark={isDark} />
              ) : !filas ? (
                <ActivityIndicator color={colors.textSub} style={{ marginTop: 30 }} />
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <DatoResumen valor={delPeriodo.length} etiqueta="En el periodo" detalle={(PERIODOS_RESUMEN.find((x) => x.valor === periodo) || { texto: periodo }).texto.toLowerCase()} categoria="Bautismos" isDark={isDark} />
                    <DatoResumen valor={esteAnio} etiqueta={`En ${anioActual}`} detalle="en lo que va del año" categoria="Calendario" isDark={isDark} />
                    <DatoResumen valor={filas.length} etiqueta="En total" detalle="registrados en la app" categoria="Usuarios" isDark={isDark} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <TarjetaResumen titulo={`Por mes · ${anioGrafica}`} subtitulo="Bautismos de cada mes" ancho={anchoTarjeta(columnas, true)} isDark={isDark}>
                      <BarrasApiladas columnas={porMes} isDark={isDark} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Quién bautizó" subtitulo="En el periodo" ancho={anchoTarjeta(columnas)} isDark={isDark}>
                      <ListaResumen lista={quienes} vacia="Sin bautismos en este periodo." isDark={isDark} armar={(x, i) => <FilaResumen key={x.nombre} primera={i === 0} avatar={inicialesDe(x.nombre)} nombre={x.nombre} etiqueta={x.n === 1 ? '1 bautismo' : `${x.n} bautismos`} categoria="Bautismos" isDark={isDark} />} />
                    </TarjetaResumen>
                    <TarjetaResumen titulo="Bautismos del periodo" subtitulo="Del más reciente al más antiguo" ancho={anchoTarjeta(columnas, columnas === 3)} isDark={isDark}>
                      <ListaResumen lista={[...delPeriodo].reverse()} vacia="Sin bautismos en este periodo." isDark={isDark} armar={(b, i) => <FilaResumen key={b.id} primera={i === 0} avatar={inicialesDe(b.nombre_completo)} nombre={b.nombre_completo} detalle={`${b.bautizo ? `Bautizó: ${b.bautizo}` : 'Sin dato de quién bautizó'}${b.lugar ? ` · ${b.lugar}` : ''}`} etiqueta={fechaCorta(b.fecha)} categoria="Bautismos" isDark={isDark} />} />
                    </TarjetaResumen>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Si la app se recarga en una pantalla que necesita datos de la anterior (por ejemplo, una clase),
// regresa al inicio en lugar de quedarse en blanco
const requiereDatos = (Pantalla, valido) => {
  const Envuelta = (props) => {
    const ok = valido((props.route && props.route.params) || {});
    useEffect(() => {
      if (!ok) props.navigation.reset({ index: 0, routes: [{ name: 'MenuPrincipal' }] });
    }, [ok]);
    return ok ? <Pantalla {...props} /> : null;
  };
  return Envuelta;
};
const esObjeto = (x) => !!x && typeof x === 'object';
const PantallaTemas = requiereDatos(TemasScreen, (p) => !!p.grupo);
const PantallaClases = requiereDatos(ClasesScreen, (p) => esObjeto(p.tema) && !!p.grupo);
const PantallaClaseDetalle = requiereDatos(ClaseDetalleScreen, (p) => esObjeto(p.clase) && esObjeto(p.tema) && !!p.grupo);
const PantallaDomingos = requiereDatos(DomingosScreen, (p) => !!p.grupo);
const PantallaDomingoDetalle = requiereDatos(DomingoDetalleScreen, (p) => !!p.grupo && !!p.fecha);
const PantallaDetalleUsuario = requiereDatos(DetalleUsuarioScreen, (p) => esObjeto(p.maestro));

export default function App() {
  // El modo oscuro se guarda en el dispositivo para que se respete al volver a abrir la app
  const [isDark, setIsDark] = useState(() => {
    try {
      return Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage.getItem('modo_oscuro') === '1';
    } catch (e) {
      return false;
    }
  });
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [rutaInicial, setRutaInicial] = useState('Login');

  // Sincroniza la barra de estado del navegador/PWA con el modo oscuro o claro.
  // app.json trae un themeColor fijo que solo aplica al abrir la app por primera vez;
  // esto lo actualiza en vivo cada vez que cambia isDark.
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      let meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', getColors(isDark).background);
      document.documentElement.style.backgroundColor = getColors(isDark).background;
      document.body.style.backgroundColor = getColors(isDark).background;
      // Barra de desplazamiento delgada y redondeada, clara u oscura según el tema (se nota en PC)
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
      let estiloBarra = document.getElementById('estilo-barra');
      if (!estiloBarra) {
        estiloBarra = document.createElement('style');
        estiloBarra.id = 'estilo-barra';
        document.head.appendChild(estiloBarra);
      }
      const pulgar = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)';
      const pulgarEncima = isDark ? 'rgba(255,255,255,0.38)' : 'rgba(0,0,0,0.32)';
      estiloBarra.textContent = `
        * { scrollbar-width: thin; scrollbar-color: ${pulgar} transparent; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${pulgar}; border-radius: 999px; }
        ::-webkit-scrollbar-thumb:hover { background: ${pulgarEncima}; }
        ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
      `;
    }
  }, [isDark]);

  // Inicializa OneSignal por su cuenta, sin bloquear el resto de la app si falla
  useEffect(() => {
    iniciarOneSignal();
  }, []);

  // Revisa si ya hay una sesión real de Supabase guardada, sin esperar a OneSignal
  useEffect(() => {
    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session) {
          const { data } = await supabase.from('maestros').select('*').eq('user_id', session.user.id).single();
          if (data) {
                        usuarioActivoGlobal = data.nombre_usuario;
            guardarAccesoGlobal(data);
            vincularOneSignal(data.nombre_usuario);
            setRutaInicial('MenuPrincipal');
          }
        }
      } catch (e) {
        console.error('Error leyendo sesión:', e);
      } finally {
        setCargandoSesion(false);
      }
    })();
  }, []);

  if (cargandoSesion) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  }

  const toggleTheme = () => {
    const nuevo = !isDark;
    setIsDark(nuevo);
    AsyncStorage.setItem('modo_oscuro', nuevo ? '1' : '0').catch(() => {});
  };
  const colors = getColors(isDark);

  // Tema global para React Navigation, elimina el flasheo blanco vinculando el Root al fondo actual
  const MyTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.background,
      text: colors.textMain,
      border: colors.background,
    },
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
        <NavigationContainer theme={MyTheme} linking={linking}>
          <Stack.Navigator
            initialRouteName={rutaInicial}
            screenOptions={{
              headerShadowVisible: false,
              headerTitleStyle: { fontFamily: 'serif', fontWeight: 'bold' },
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="MenuPrincipal" component={MenuPrincipalScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Notificaciones" component={NotificacionesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Grupos" component={GruposScreen} options={{ headerShown: false }} />
            <Stack.Screen name="VistaAdmin" component={VistaAdminScreen} options={{ headerShown: false }} />
            <Stack.Screen name="MiRol" component={MiRolScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Roles" component={RolesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Cena" component={CenaScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Temas" component={PantallaTemas} options={{ headerShown: false }} />
            <Stack.Screen name="Clases" component={PantallaClases} options={{ headerShown: false }} />
            <Stack.Screen name="ClaseDetalle" component={PantallaClaseDetalle} options={{ headerShown: false }} />
            <Stack.Screen name="Domingos" component={PantallaDomingos} options={{ headerShown: false }} />
            <Stack.Screen name="DomingoDetalle" component={PantallaDomingoDetalle} options={{ headerShown: false }} />
            <Stack.Screen name="Coritos" component={CoritosScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Tablon" component={TablonScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Admin" component={AdminScreen} options={{ headerShown: false }} />
            <Stack.Screen name="TodosUsuarios" component={TodosUsuariosScreen} options={{ headerShown: false }} />
            <Stack.Screen name="DetalleUsuario" component={PantallaDetalleUsuario} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenAsistencia" component={ResumenAsistenciaScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenCena" component={ResumenCenaScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenClases" component={ResumenClasesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenPredicaciones" component={ResumenPredicacionesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenAnexo" component={ResumenAnexoScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenBautismos" component={ResumenBautismosScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenPeticiones" component={ResumenPeticionesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ResumenJovenes" component={ResumenJovenesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="RolAnexo" component={RolAnexoScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Calendario" component={CalendarioScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Peticiones" component={PeticionesScreen} options={{ headerShown: false }} />
          </Stack.Navigator>
        </NavigationContainer>
        <MensajeLigero />
      </View>
    </ThemeContext.Provider>
  );
}

// ==========================================
// ESTILOS Optimizados para Tablets y Modo Horizontal
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Ajuste universal de márgenes para cámara (Notch)
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : Platform.OS === 'ios' ? 40 : 0,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerSoloText: { paddingBottom: 10, paddingTop: 5 },
  headerRowSpaceBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 5, paddingBottom: 10 },
  title: { fontSize: 22, letterSpacing: 1, fontWeight: 'bold', marginRight: 10 },
  titleMini: { fontSize: 18, letterSpacing: 1.5, fontFamily: 'serif' },
  subtitle: { fontSize: 14, marginTop: 5 },

  gruposContainer: { paddingVertical: 10, gap: 16 },

  listContainer: { width: '100%' },
  card: { borderRadius: 30, padding: 22 },
  cardLight: { borderWidth: 1, marginBottom: 16 },
  textContainer: { flex: 1, paddingRight: 10 },
  topicTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  topicSubtitle: { fontSize: 14, flex: 1, marginBottom: 5 },

  detalleTitleMain: { fontSize: 22, fontWeight: 'bold', marginBottom: 6 },
  detalleSubtitle: { fontSize: 15, fontWeight: '600' },
  detalleBase: { fontSize: 14, fontStyle: 'italic', marginTop: 6 },
  seccionDetalle: { marginBottom: 20 },
  seccionTitulo: { fontSize: 16, fontWeight: 'bold', marginBottom: 6, textTransform: 'uppercase' },
  seccionTexto: { fontSize: 18, fontWeight: '500', lineHeight: 28 },

  formGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 18, padding: 15, fontSize: 16 },
  primaryButton: { backgroundColor: '#4A5568', padding: 17, borderRadius: 999, alignItems: 'center', marginTop: 10, flexDirection: 'row', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.6 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },
  aceptarDiscreto: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, marginLeft: 10 },
  aceptarDiscretoText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  cancelarButton: { backgroundColor: 'transparent', borderWidth: 1, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999 },
  cancelarButtonText: { fontWeight: 'bold', fontSize: 13 },
  emptyState: { padding: 30, alignItems: 'center', borderWidth: 1, borderRadius: 28, marginTop: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 22 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '80%', maxWidth: 400, borderRadius: 32, padding: 24, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  modalMessage: { fontSize: 15, textAlign: 'center', marginBottom: 25, lineHeight: 22 },
  modalButtons: { flexDirection: 'row', justifyContent: 'center' },
  modalCancelBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 999, marginRight: 10, borderWidth: 1 },
  modalCancelText: { fontWeight: 'bold', fontSize: 15 },
  modalConfirmBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 999 },
  modalConfirmText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  divider: { height: 1, marginVertical: 25 },

  equipoFolder: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 18, borderRadius: 28, marginBottom: 12 },
  equipoFolderTitle: { fontSize: 16, fontWeight: 'bold' },
  equipoFolderSub: { fontSize: 13, marginTop: 2 },
  backToEquiposBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, paddingVertical: 5 },
  backToEquiposText: { marginLeft: 8, fontSize: 14, fontWeight: 'bold' },
  userRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, paddingVertical: 15, paddingHorizontal: 22, borderRadius: 32, marginBottom: 10 },
  userTextName: { fontSize: 16, fontWeight: 'bold' },
  userTextPin: { fontSize: 13, marginTop: 2 },
  actionBtnBlue: { padding: 10, backgroundColor: 'rgba(74, 85, 104, 0.2)', borderRadius: 14, marginLeft: 6 },
  actionBtnGray: { padding: 10, backgroundColor: 'rgba(74, 85, 104, 0.2)', borderRadius: 14, marginLeft: 6 },
  actionBtnRed: { padding: 10, backgroundColor: 'rgba(255, 183, 161, 0.2)', borderRadius: 14, marginLeft: 6 },

  autoGenBox: { borderWidth: 1, padding: 15, borderRadius: 20, marginBottom: 20 },
  autoGenTitle: { fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 10 },
  autoGenRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  autoGenLabel: { width: 100, fontSize: 14, fontWeight: '500' },
  autoGenInput: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 8, fontSize: 14 },
});