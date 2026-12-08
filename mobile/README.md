# NextCut — Telas de Onboarding (React Native + Expo para Android)

Este guia contém a implementação pronta em **React Native + Expo + TypeScript** espelhando 1:1 as 4 telas de entrada do **NextCut** (`ONBOARD` Splash, `ONBOARD1`, `ONBOARD2`, `ONBOARD3`) sincronizadas com o projeto web Next.js.

## Dependências Expo Recomendadas

```bash
npx expo install expo-linear-gradient react-native-safe-area-context
```

## Configuração Android (`app.json`)

```json
{
  "expo": {
    "name": "NextCut",
    "slug": "nextcut",
    "scheme": "nextcut",
    "version": "1.0.0",
    "orientation": "portrait",
    "backgroundColor": "#0B0F47",
    "splash": {
      "image": "./assets/Group_1194_155cb884.png",
      "resizeMode": "contain",
      "backgroundColor": "#0B0F47"
    },
    "android": {
      "package": "com.nextcut.app",
      "adaptiveIcon": {
        "foregroundImage": "./assets/pwa-maskable-512x512.png",
        "backgroundColor": "#0B0F47"
      }
    }
  }
}
```

## Tela de Onboarding (`OnboardingScreen.tsx`)

```tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  ImageSourcePropType,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SlideItem {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  image: ImageSourcePropType;
}

const SLIDES: SlideItem[] = [
  {
    id: 'slide-1',
    title: 'Bem-Vindo ao Sistema',
    description:
      'Encontre a melhor experiência de higiene na sua cidade com apenas um toque! Não perca o corte de cabelo ou o tratamento dos seus sonhos. Vamos começar agora!',
    ctaLabel: 'Vamos Começar',
    image: require('../../public/assets/aistudio/homem1_4557f882.png'),
  },
  {
    id: 'slide-2',
    title: 'Procurando um Serviço?',
    description:
      'Encontre a melhor barbearia ao seu redor em segundos, marque uma consulta e desfrute da melhor experiência de higiene.',
    ctaLabel: 'Vamos Começar',
    image: require('../../public/assets/aistudio/homem2_b16977f3.png'),
  },
  {
    id: 'slide-3',
    title: 'Tudo nas suas mãos',
    description:
      'Com NextCut, encontre barbearias de alta qualidade, veja avaliações e marque consultas facilmente. Consiga uma aparência confiante!',
    ctaLabel: 'Vamos Começar',
    image: require('../../public/assets/aistudio/homem3_5f1ea4b5.png'),
  },
];

interface Props {
  onFinish: () => void;
}

export default function OnboardingScreen({ onFinish }: Props) {
  const [showSplash, setShowSplash] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<SlideItem>>(null);

  useEffect(() => {
    if (!showSplash) return;
    const timer = setTimeout(() => setShowSplash(false), 2600);
    return () => clearTimeout(timer);
  }, [showSplash]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const idx = viewableItems[0]?.index;
      if (typeof idx === 'number') {
        setActiveIndex(idx);
      }
    }
  ).current;

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({
        index: activeIndex + 1,
        animated: true,
      });
    } else {
      onFinish();
    }
  };

  if (showSplash) {
    return (
      <Pressable style={styles.flex} onPress={() => setShowSplash(false)}>
        <StatusBar barStyle="light-content" backgroundColor="#0B0F47" />
        <LinearGradient
          colors={['#131A66', '#10165C', '#080B2E']}
          style={styles.splashContainer}
        >
          <Image
            source={require('../../public/assets/aistudio/Group_1194_155cb884.png')}
            style={styles.splashLogo}
            resizeMode="contain"
          />
          <View style={styles.homePill} />
        </LinearGradient>
      </Pressable>
    );
  }

  const currentSlide = SLIDES[activeIndex];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ECEFF3" />

      <View style={styles.topActions}>
        <Pressable onPress={onFinish} hitSlop={12}>
          <Text style={styles.skipText}>Pular</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        renderItem={({ item }) => (
          <View style={[styles.slideFrame, { width: SCREEN_WIDTH }]}>
            <Image
              source={item.image}
              style={styles.portrait}
              resizeMode="contain"
            />
          </View>
        )}
      />

      <View style={styles.card}>
        <Text style={styles.title}>{currentSlide.title}</Text>
        <Text style={styles.description}>{currentSlide.description}</Text>

        <View style={styles.dotsRow}>
          {SLIDES.map((item, index) => {
            const active = index === activeIndex;
            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  listRef.current?.scrollToIndex({ index, animated: true })
                }
                hitSlop={10}
              >
                <View style={[styles.dot, active && styles.dotActive]} />
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={handleNext} style={styles.ctaWrapper}>
          <LinearGradient
            colors={['#2D8AF8', '#164DA8']}
            style={styles.ctaButton}
          >
            <Text style={styles.ctaText}>{currentSlide.ctaLabel}</Text>
          </LinearGradient>
        </Pressable>

        <View style={styles.homePill} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 24,
  },
  splashLogo: {
    width: 220,
    height: 220,
  },
  container: {
    flex: 1,
    backgroundColor: '#ECEFF3',
  },
  topActions: {
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#262B35',
    opacity: 0.7,
  },
  slideFrame: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: -20,
  },
  portrait: {
    width: '92%',
    height: '100%',
  },
  card: {
    marginHorizontal: 14,
    backgroundColor: '#262B35',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  description: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 20,
    color: '#C7CDD7',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginVertical: 20,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#2478E6',
  },
  ctaWrapper: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  ctaButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  homePill: {
    width: 112,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignSelf: 'center',
    marginTop: 18,
  },
});
```


## Telas Iniciais de Agendamento (Home, Detalhes + Carrossel e Agendados)

Abaixo está o código React Native + Expo sincronizado com os tokens visuais, textos e as 5 imagens do carrossel (`barber1`..`barber5`) das telas web.

```tsx
// mobile/src/screens/ServiceDetailsScreen.tsx
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const BANNER_IMAGES = [
  require('../../public/assets/aistudio/barber1_d11200ba.png'),
  require('../../public/assets/aistudio/barber2_c26ef8c6.png'),
  require('../../public/assets/aistudio/barber3_83e461f0.png'),
  require('../../public/assets/aistudio/barber4_7c28c795.png'),
  require('../../public/assets/aistudio/barber5_9c9f52de.png'),
];

export function ServiceDetailsScreen({ onBook }: { onBook: () => void }) {
  const [activeSlide, setActiveSlide] = useState(0);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const idx = viewableItems[0]?.index;
      if (typeof idx === 'number') setActiveSlide(idx);
    }
  ).current;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }}>
        <View style={styles.bannerWrap}>
          <FlatList
            data={BANNER_IMAGES}
            keyExtractor={(_, idx) => `banner-${idx}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
            renderItem={({ item }) => (
              <Image source={item} style={{ width, height: 320 }} resizeMode="cover" />
            )}
          />
        </View>

        <View style={styles.sheet}>
          <View style={styles.dots}>
            {BANNER_IMAGES.map((_, idx) => (
              <View
                key={idx}
                style={[styles.dot, idx === activeSlide && styles.dotActive]}
              />
            ))}
          </View>

          <View style={styles.titleRow}>
            <Text style={styles.title}>Corte Degradê - Clássico</Text>
            <View style={styles.statusTag}>
              <Text style={styles.statusText}>Aberto</Text>
            </View>
          </View>

          <Text style={styles.meta}>Fortaleza - CE, Aldeota Av Santos Dummont</Text>
          <Text style={styles.rating}>4.8 (3.279 avaliações)</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={onBook} style={styles.ctaWrap}>
          <LinearGradient colors={['#2D8AF8', '#164DA8']} style={styles.cta}>
            <Text style={styles.ctaText}>Agendar</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  bannerWrap: { height: 320, backgroundColor: '#111827' },
  sheet: {
    marginTop: -24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD5E1' },
  dotActive: { width: 22, backgroundColor: '#1E5AF2' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  statusTag: { backgroundColor: '#E7F8F0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 12, fontWeight: '600', color: '#057A55' },
  meta: { marginTop: 8, fontSize: 13, color: '#6B7280' },
  rating: { marginTop: 4, fontSize: 13, fontWeight: '700', color: '#1E5AF2' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 16,
  },
  ctaWrap: { borderRadius: 12, overflow: 'hidden' },
  cta: { height: 48, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
```

## Telas de Autenticação com Clerk (`@clerk/clerk-expo`)

```bash
npx expo install @clerk/clerk-expo expo-secure-store
```

```tsx
// mobile/src/screens/AuthFlowScreen.tsx
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSignIn } from '@clerk/clerk-expo';

export function AuthFlowScreen({
  apiBaseUrl,
  onSuccess,
}: {
  apiBaseUrl: string;
  onSuccess: () => void;
}) {
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!signInLoaded) return;
    setError(null);
    try {
      const res = await signIn.create({ identifier: email.trim(), password });
      if (res.status === 'complete' && res.createdSessionId) {
        await setSignInActive({ session: res.createdSessionId });
        onSuccess();
      }
    } catch {
      setError('Email ou senha incorretos.');
    }
  };

  const handleRegister = async () => {
    if (!signInLoaded) return;
    setError(null);
    try {
      const response = await fetch(`${apiBaseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email: email.trim(),
          countryCode: '+55',
          phone,
          password,
          confirmPassword: password,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ticket) {
        setError(data.error || 'Não foi possível criar sua conta.');
        return;
      }
      const res = await signIn.create({ strategy: 'ticket', ticket: data.ticket });
      if (res.status === 'complete' && res.createdSessionId) {
        await setSignInActive({ session: res.createdSessionId });
        onSuccess();
      }
    } catch {
      setError('Não foi possível criar sua conta.');
    }
  };

  return (
    <ScrollView style={authStyles.root} contentContainerStyle={authStyles.content}>
      {mode === 'login' && (
        <>
          <Image
            source={require('../../public/assets/aistudio/login_barber_hero.png')}
            style={authStyles.hero}
            resizeMode="cover"
          />
          <View style={authStyles.sheet}>
            <Text style={authStyles.title}>Bem-Vindo de Volta</Text>
            <Text style={authStyles.subtitle}>
              Por favor, Logue usando seus dados para ter acesso aos nossos serviços
            </Text>
            {error && <Text style={authStyles.error}>{error}</Text>}
            <TextInput
              style={authStyles.input}
              placeholder="Joesamanta@gmail.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={authStyles.input}
              placeholder="Senha"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <Pressable onPress={handleLogin} style={authStyles.btnWrap}>
              <LinearGradient colors={['#2D8AF8', '#1B47A8']} style={authStyles.btn}>
                <Text style={authStyles.btnText}>Login</Text>
              </LinearGradient>
            </Pressable>
            <Pressable onPress={() => setMode('register')}>
              <Text style={authStyles.linkText}>Não possui uma conta? Registre-se</Text>
            </Pressable>
          </View>
        </>
      )}

      {mode === 'register' && (
        <View style={authStyles.sheetFlat}>
          <Text style={authStyles.title}>Registre-se aqui</Text>
          <Text style={authStyles.subtitle}>
            Se registre com seus dados para ter sua conta criada no aplicativo.
          </Text>
          {error && <Text style={authStyles.error}>{error}</Text>}
          <TextInput style={authStyles.input} placeholder="João Ryan" value={fullName} onChangeText={setFullName} />
          <TextInput style={authStyles.input} placeholder="Joesamanta@gmail.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <TextInput style={authStyles.input} placeholder="+55 99999-9999" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <TextInput style={authStyles.input} placeholder="Crie uma senha" value={password} onChangeText={setPassword} secureTextEntry />
          <Pressable onPress={handleRegister} style={authStyles.btnWrap}>
            <LinearGradient colors={['#2D8AF8', '#1B47A8']} style={authStyles.btn}>
              <Text style={authStyles.btnText}>Registrar</Text>
            </LinearGradient>
          </Pressable>
          <Pressable onPress={() => setMode('login')}>
            <Text style={authStyles.linkText}>Já possui uma Conta? Entrar</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const authStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { flexGrow: 1 },
  hero: { width: '100%', height: 240, backgroundColor: '#296FC9' },
  sheet: {
    flex: 1,
    marginTop: -24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: 24,
    gap: 14,
  },
  sheetFlat: { flex: 1, padding: 24, paddingTop: 48, gap: 14 },
  title: { fontSize: 24, fontWeight: '700', color: '#232B6B' },
  subtitle: { fontSize: 13, color: '#7D8597', lineHeight: 19 },
  input: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    fontSize: 14,
  },
  btnWrap: { borderRadius: 10, overflow: 'hidden', marginTop: 8 },
  btn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  linkText: { textAlign: 'center', fontSize: 13, color: '#1E5AF2', fontWeight: '600', marginTop: 8 },
  error: { color: '#B91C1C', fontSize: 12, fontWeight: '500' },
});
```

---

## Telas de Perfil, Conta, Nível de Membro, Segurança, Ajuda e Sobre (React Native + Expo)

```bash
npx expo install expo-image-picker
```

```tsx
// mobile/ProfileFlowScreen.tsx
import React, { useState } from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

type SubScreen = 'default' | 'member-level' | 'account' | 'security' | 'help' | 'about';

export function ProfileFlowScreen({
  apiBaseUrl,
  initialName,
  initialEmail,
  initialLocation = 'Maracanaú, CE',
  initialAvatarUrl,
  onSignOut,
}: {
  apiBaseUrl: string;
  initialName: string;
  initialEmail: string;
  initialLocation?: string;
  initialAvatarUrl?: string;
  onSignOut: () => Promise<void>;
}) {
  const [screen, setScreen] = useState<SubScreen>('default');
  const [name, setName] = useState(initialName);
  const [location, setLocation] = useState(initialLocation);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl || '');
  const [notifications, setNotifications] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      base64: true,
    });
    if (!result.canceled && result.assets[0]?.base64) {
      setAvatarUrl(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleSaveAccount = async () => {
    await fetch(`${apiBaseUrl}/api/account/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: name,
        email: initialEmail,
        location,
        phone: '',
        avatarDataUrl: avatarUrl || undefined,
      }),
    });
    setScreen('default');
  };

  const handleSavePassword = async () => {
    await fetch(`${apiBaseUrl}/api/account/security`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword }),
    });
    setScreen('default');
  };

  if (screen === 'account') {
    return (
      <ScrollView style={pStyles.whiteRoot} contentContainerStyle={pStyles.formPad}>
        <Pressable onPress={() => setScreen('default')}><Text style={pStyles.back}>← Conta</Text></Pressable>
        <Pressable onPress={handlePickPhoto} style={pStyles.avatarCenter}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={pStyles.bigAvatar} />
          ) : (
            <View style={[pStyles.bigAvatar, pStyles.avatarFallback]}><Text style={pStyles.initials}>{name.slice(0, 2).toUpperCase()}</Text></View>
          )}
          <Text style={pStyles.photoBtnText}>Alterar foto de perfil</Text>
        </Pressable>
        <TextInput style={pStyles.input} value={name} onChangeText={setName} placeholder="Nome" />
        <TextInput style={pStyles.input} value={location} onChangeText={setLocation} placeholder="Localização" />
        <Pressable onPress={handleSaveAccount} style={pStyles.btnWrap}>
          <LinearGradient colors={['#2D8AF8', '#164DA8']} style={pStyles.btn}><Text style={pStyles.btnText}>Salvar</Text></LinearGradient>
        </Pressable>
      </ScrollView>
    );
  }

  if (screen === 'security') {
    return (
      <ScrollView style={pStyles.whiteRoot} contentContainerStyle={pStyles.formPad}>
        <Pressable onPress={() => setScreen('default')}><Text style={pStyles.back}>← Segurança</Text></Pressable>
        <TextInput style={pStyles.input} value={currentPassword} onChangeText={setCurrentPassword} placeholder="Senha atual" secureTextEntry />
        <TextInput style={pStyles.input} value={newPassword} onChangeText={setNewPassword} placeholder="Digite uma senha nova" secureTextEntry />
        <TextInput style={pStyles.input} value={confirmNewPassword} onChangeText={setConfirmNewPassword} placeholder="Confirmar nova senha" secureTextEntry />
        <Pressable onPress={handleSavePassword} style={pStyles.btnWrap}>
          <LinearGradient colors={['#2D8AF8', '#164DA8']} style={pStyles.btn}><Text style={pStyles.btnText}>Salvar</Text></LinearGradient>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={pStyles.whiteRoot}>
      <ImageBackground source={require('../../public/assets/aistudio/foto-banner-nextcut_57bc93a7.jpg')} style={pStyles.hero}>
        <View style={pStyles.heroOverlay}>
          <View style={pStyles.heroRow}>
            {avatarUrl ? <Image source={{ uri: avatarUrl }} style={pStyles.avatar} /> : null}
            <View>
              <Text style={pStyles.badge}>Platinum</Text>
              <Text style={pStyles.heroName}>{name}</Text>
              <Text style={pStyles.heroSub}>{initialEmail} · {location}</Text>
            </View>
          </View>
        </View>
      </ImageBackground>
      <View style={pStyles.sheet}>
        <View style={pStyles.row}>
          <Text style={pStyles.rowText}>Notificações</Text>
          <Switch value={notifications} onValueChange={setNotifications} />
        </View>
        <Pressable style={pStyles.row} onPress={() => setScreen('account')}><Text style={pStyles.rowText}>Conta</Text></Pressable>
        <Pressable style={pStyles.row} onPress={() => setScreen('security')}><Text style={pStyles.rowText}>Segurança</Text></Pressable>
        <Pressable onPress={onSignOut} style={pStyles.btnWrap}>
          <LinearGradient colors={['#2D8AF8', '#164DA8']} style={pStyles.btn}><Text style={pStyles.btnText}>Sair</Text></LinearGradient>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const pStyles = StyleSheet.create({
  whiteRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  hero: { height: 220, backgroundColor: '#141E6B' },
  heroOverlay: { flex: 1, backgroundColor: 'rgba(16, 25, 96, 0.80)', padding: 20, justifyContent: 'center' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: '#FFFFFF' },
  badge: { alignSelf: 'flex-start', backgroundColor: '#F59E0B', color: '#FFFFFF', fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 },
  heroName: { color: '#FFFFFF', fontSize: 19, fontWeight: '700', marginTop: 4 },
  heroSub: { color: '#E2E8F0', fontSize: 12, marginTop: 2 },
  sheet: { marginTop: -24, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#FFFFFF', padding: 20, gap: 10 },
  row: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  rowText: { fontSize: 15, fontWeight: '600', color: '#1E293B' },
  formPad: { padding: 20, gap: 14 },
  back: { fontSize: 17, fontWeight: '700', color: '#232B6B', marginBottom: 8 },
  avatarCenter: { alignItems: 'center', gap: 8, marginBottom: 8 },
  bigAvatar: { width: 96, height: 96, borderRadius: 48 },
  avatarFallback: { backgroundColor: '#EEF4FF', alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 24, fontWeight: '700', color: '#1E5AF2' },
  photoBtnText: { fontSize: 12, fontWeight: '600', color: '#1E5AF2' },
  input: { height: 48, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 14, fontSize: 14 },
  btnWrap: { borderRadius: 10, overflow: 'hidden', marginTop: 12 },
  btn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
```

## Fluxo de Agendamento, Pagamento & Fatura (`BookingCheckoutFlowScreen.tsx`)

Implementação em React Native + Expo dos 3 passos de agendamento (`Book Appointment`, `Detail Appointment`, `Invoice`):

```tsx
import React, { useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function BookingCheckoutFlowScreen({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState<'book' | 'detail' | 'invoice'>('book');
  const [selectedDay, setSelectedDay] = useState(15);
  const [selectedTime, setSelectedTime] = useState('08:00');
  const [selectedServices, setSelectedServices] = useState<string[]>(['degrade', 'barba']);
  const [couponCode, setCouponCode] = useState('DISC20PERCEN');
  const [couponApplied, setCouponApplied] = useState(true);

  const subtotal = (selectedServices.includes('degrade') ? 20 : 0) + (selectedServices.includes('barba') ? 10 : 0);
  const discount = couponApplied ? 5 : 0;
  const total = Math.max(0, subtotal - discount);

  if (step === 'invoice') {
    return (
      <ScrollView style={bStyles.root}>
        <ImageBackground source={require('../assets/foto-banner-nextcut.jpg')} style={bStyles.heroInvoice}>
          <View style={bStyles.heroOverlay}>
            <View style={bStyles.medallion}><Text style={bStyles.checkIcon}>✓</Text></View>
            <Text style={bStyles.heroTitle}>Agendamento Concluído</Text>
            <Text style={bStyles.heroSub}>Verifique o menu de reservas para obter informações detalhadas.</Text>
          </View>
        </ImageBackground>
        <View style={bStyles.sheet}>
          <Text style={bStyles.shopTitle}>Barbearia o Chefão</Text>
          <Text style={bStyles.shopSub}>Basic haircut , Message</Text>
          <View style={bStyles.divider} />
          <Text style={bStyles.secTitle}>Informações de Pagamento</Text>
          <View style={bStyles.row}><Text style={bStyles.rowText}>Corte Degradê</Text><Text style={bStyles.valText}>$20</Text></View>
          <View style={bStyles.row}><Text style={bStyles.rowText}>Barba</Text><Text style={bStyles.valText}>$10</Text></View>
          <View style={bStyles.row}><Text style={bStyles.discText}>Cupom de Desconto</Text><Text style={bStyles.discVal}>-$5</Text></View>
          <View style={bStyles.dashed} />
          <View style={bStyles.row}><Text style={bStyles.totalText}>Preço</Text><Text style={bStyles.totalVal}>$25</Text></View>
          <View style={bStyles.btnRow}>
            <Pressable onPress={onFinish} style={bStyles.btnFlex}>
              <LinearGradient colors={['#2D8AF8', '#164DA8']} style={bStyles.btn}><Text style={bStyles.btnText}>Voltar</Text></LinearGradient>
            </Pressable>
            <Pressable onPress={() => Alert.alert('Comprovante', 'Fatura baixada com sucesso!')} style={[bStyles.btnFlex, bStyles.btnOutline]}>
              <Text style={bStyles.btnOutlineText}>Download</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (step === 'detail') {
    return (
      <ScrollView style={bStyles.root}>
        <ImageBackground source={require('../assets/foto-banner-nextcut.jpg')} style={bStyles.heroDetail}>
          <View style={bStyles.heroOverlay}>
            <Text style={bStyles.headerTitle}>Detalhes do Agendamento</Text>
            <View style={bStyles.shopRow}>
              <Image source={require('../assets/barber1.png')} style={bStyles.shopAvatar} />
              <View>
                <Text style={bStyles.shopName}>Barbearia o Chefão</Text>
                <Text style={bStyles.shopLoc}>Av Santos Dummont Aldeota · ★ 5.0 (24)</Text>
              </View>
            </View>
          </View>
        </ImageBackground>
        <View style={bStyles.sheet}>
          <Text style={bStyles.secTitle}>📅 Data e Hora</Text>
          <Text style={bStyles.dateText}>Quinta, 15 de Outubro, {selectedTime}</Text>
          <Text style={bStyles.secTitle}>✂️ Serviços selecionados</Text>
          <View style={bStyles.row}><Text style={bStyles.rowText}>Corte Degradê</Text><Text style={bStyles.valText}>$20</Text></View>
          <View style={bStyles.row}><Text style={bStyles.rowText}>Barba</Text><Text style={bStyles.valText}>$10</Text></View>
          <Text style={bStyles.secTitle}>Use um Cupom (Opcional)</Text>
          <View style={bStyles.couponRow}>
            <TextInput value={couponCode} onChangeText={setCouponCode} style={bStyles.couponInput} />
            <Pressable onPress={() => setCouponApplied(true)} style={bStyles.applyBtn}><Text style={bStyles.applyBtnText}>Aplicar</Text></Pressable>
          </View>
          <Text style={bStyles.activeCouponText}>O cupom está ativo (-$5)</Text>
          <View style={bStyles.dashed} />
          <View style={bStyles.row}><Text style={bStyles.totalText}>Valor Total</Text><Text style={bStyles.totalVal}>$25</Text></View>
          <Pressable onPress={() => setStep('invoice')} style={bStyles.btnWrap}>
            <LinearGradient colors={['#2D8AF8', '#164DA8']} style={bStyles.btn}><Text style={bStyles.btnText}>Pagar Agora</Text></LinearGradient>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={bStyles.root}>
      <View style={bStyles.header}><Text style={bStyles.headerTitleDark}>Book Appointmnet</Text></View>
      <View style={bStyles.pad}>
        <Text style={bStyles.secTitle}>Escolha uma data</Text>
        <View style={bStyles.monthPill}><Text style={bStyles.monthText}>Outubro 2026</Text></View>
        <View style={bStyles.gridDays}>
          {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31].map(d => (
            <Pressable key={d} onPress={() => setSelectedDay(d)} style={[bStyles.dayCell, selectedDay === d && bStyles.daySelected]}>
              <Text style={[bStyles.dayText, selectedDay === d && bStyles.dayTextSel]}>{d}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={bStyles.secTitle}>Selecione um Horario</Text>
        <View style={bStyles.timeGrid}>
          {['08:00', '08:30', '09:30', '10:00', '10:30', '11:30', '13:00', '15:30', '17:00', '17:30'].map(t => (
            <Pressable key={t} onPress={() => setSelectedTime(t)} style={[bStyles.timePill, selectedTime === t && bStyles.timePillSel]}>
              <Text style={[bStyles.timeText, selectedTime === t && bStyles.timeTextSel]}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <View style={bStyles.summaryBox}>
          <Text style={bStyles.secTitle}>Extrato de pagamento</Text>
          <View style={bStyles.row}><Text style={bStyles.rowText}>Corte Degradê</Text><Text style={bStyles.valText}>$20</Text></View>
          <View style={bStyles.row}><Text style={bStyles.rowText}>Barba</Text><Text style={bStyles.valText}>$10</Text></View>
          <View style={bStyles.dashed} />
          <View style={bStyles.row}><Text style={bStyles.totalText}>Valor total</Text><Text style={bStyles.totalVal}>$30</Text></View>
        </View>
        <Pressable onPress={() => setStep('detail')} style={bStyles.btnWrap}>
          <LinearGradient colors={['#2D8AF8', '#164DA8']} style={bStyles.btn}><Text style={bStyles.btnText}>Detalhes do Serviço</Text></LinearGradient>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const bStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  pad: { padding: 20 },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  headerTitleDark: { fontSize: 17, fontWeight: '700', color: '#1F2937' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#FFFFFF', marginBottom: 12 },
  secTitle: { fontSize: 14, fontWeight: '700', color: '#1F2937', marginVertical: 10 },
  monthPill: { height: 42, backgroundColor: '#DCEBFF', borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  monthText: { fontSize: 14, fontWeight: '700', color: '#1E5AF2' },
  gridDays: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 },
  dayCell: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  daySelected: { backgroundColor: '#3898FF' },
  dayText: { fontSize: 12, fontWeight: '600', color: '#1F2937' },
  dayTextSel: { color: '#FFFFFF', fontWeight: '700' },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  timePill: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#93C5FD', backgroundColor: '#EFF6FF' },
  timePillSel: { backgroundColor: '#3898FF', borderColor: '#3898FF' },
  timeText: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  timeTextSel: { color: '#FFFFFF' },
  summaryBox: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', marginTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  rowText: { fontSize: 13, color: '#475569' },
  valText: { fontSize: 13, fontWeight: '600', color: '#1F2937' },
  discText: { fontSize: 13, color: '#15803D' },
  discVal: { fontSize: 13, fontWeight: '600', color: '#15803D' },
  dashed: { borderBottomWidth: 1, borderColor: '#CBD5E1', borderStyle: 'dashed', marginVertical: 10 },
  totalText: { fontSize: 14, fontWeight: '700', color: '#1F2937' },
  totalVal: { fontSize: 18, fontWeight: '700', color: '#1F2937' },
  heroInvoice: { height: 260, backgroundColor: '#141E6B' },
  heroDetail: { height: 180, backgroundColor: '#141E6B' },
  heroOverlay: { flex: 1, backgroundColor: 'rgba(16, 25, 96, 0.85)', padding: 20, alignItems: 'center', justifyContent: 'center' },
  medallion: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  checkIcon: { fontSize: 32, fontWeight: '900', color: '#1E5AF2' },
  heroTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 4 },
  sheet: { marginTop: -24, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#FFFFFF', padding: 20 },
  shopTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  shopSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 14 },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' },
  shopAvatar: { width: 56, height: 56, borderRadius: 12 },
  shopName: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  shopLoc: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  dateText: { fontSize: 13, fontWeight: '600', color: '#111827', marginBottom: 10 },
  couponRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  couponInput: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 12, fontSize: 12, fontWeight: '700' },
  applyBtn: { backgroundColor: '#3898FF', paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  activeCouponText: { fontSize: 11, color: '#15803D', fontWeight: '600', marginTop: 4 },
  btnWrap: { borderRadius: 12, overflow: 'hidden', marginTop: 16 },
  btn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  btnFlex: { flex: 1 },
  btnOutline: { height: 48, borderRadius: 12, borderWidth: 2, borderColor: '#1E5AF2', alignItems: 'center', justifyContent: 'center' },
  btnOutlineText: { color: '#1E5AF2', fontSize: 15, fontWeight: '700' },
});
```




---

## Telas de Reserva Ativa, Google Maps Percurso, Avaliação, Histórico, Tabela de Preços e Perfis (React Native + Expo)

```bash
npx expo install react-native-maps
```

```tsx
// mobile/src/screens/ReservaTrackingScreen.tsx
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type Stage = 'reservado' | 'aguardo' | 'processo' | 'finalizado';

export function ReservaTrackingScreen({
  onOpenMapsRoute,
  onOpenMessages,
}: {
  onOpenMapsRoute: () => void;
  onOpenMessages: () => void;
}) {
  const [tab, setTab] = useState<'ativa' | 'historico' | 'rating' | 'precos' | 'perfis'>('ativa');
  const [stage, setStage] = useState<Stage>('reservado');
  const [stars, setStars] = useState(4);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Maravilhoso', 'Ótimo Serviço']);
  const [comment, setComment] = useState('');

  if (tab === 'rating') {
    return (
      <ScrollView style={rStyles.root}>
        <View style={rStyles.navyHero}>
          <Pressable onPress={() => setTab('ativa')}>
            <Text style={rStyles.backWhite}>← Classificação e revisão</Text>
          </Pressable>
          <View style={rStyles.heroShopRow}>
            <Image source={require('../assets/barber1.png')} style={rStyles.shopImg} />
            <View>
              <Text style={rStyles.shopNameWhite}>Barbearia o Chefão</Text>
              <Text style={rStyles.shopAddrWhite}>Av Santos Dummont Aldeota · ★ 5.0 (24)</Text>
            </View>
          </View>
        </View>
        <View style={rStyles.sheet}>
          <Text style={rStyles.label}>Avaliação ({stars.toFixed(1)})</Text>
          <View style={rStyles.starRow}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Pressable key={s} onPress={() => setStars(s)}>
                <Text style={[rStyles.star, s <= stars && rStyles.starActive]}>★</Text>
              </Pressable>
            ))}
          </View>
          <Text style={rStyles.label}>Descrição</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            multiline
            placeholder="Escreva sua avaliação..."
            style={rStyles.textarea}
          />
          <View style={rStyles.tagsWrap}>
            {['Maravilhoso', 'Ótimo Serviço', 'Satisfeito', 'Confortável', 'Recomendo'].map((t) => {
              const active = selectedTags.includes(t);
              return (
                <Pressable
                  key={t}
                  onPress={() =>
                    setSelectedTags((prev) =>
                      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
                    )
                  }
                  style={[rStyles.tag, active && rStyles.tagActive]}
                >
                  <Text style={[rStyles.tagText, active && rStyles.tagTextActive]}>{t}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={() => setTab('historico')} style={rStyles.ctaWrap}>
            <LinearGradient colors={['#2D8AF8', '#164DA8']} style={rStyles.cta}>
              <Text style={rStyles.ctaText}>Enviar</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={rStyles.root}>
      <View style={rStyles.navyHeader}>
        <Text style={rStyles.headerTitle}>Reserva</Text>
        <Text style={rStyles.headerBrand}>NextCut</Text>
      </View>

      <View style={rStyles.sheet}>
        <View style={rStyles.switcher}>
          {(['ativa', 'historico', 'precos', 'perfis'] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => setTab(item)}
              style={[rStyles.switchBtn, tab === item && rStyles.switchBtnActive]}
            >
              <Text style={[rStyles.switchText, tab === item && rStyles.switchTextActive]}>
                {item === 'ativa'
                  ? 'Reserva Ativa'
                  : item === 'historico'
                    ? 'Histórico'
                    : item === 'precos'
                      ? 'Preços'
                      : 'Perfis'}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'ativa' && (
          <View style={{ gap: 14 }}>
            <View style={rStyles.stagesRow}>
              {(['reservado', 'aguardo', 'processo', 'finalizado'] as const).map((st) => (
                <Pressable
                  key={st}
                  onPress={() => setStage(st)}
                  style={[rStyles.stagePill, stage === st && rStyles.stagePillActive]}
                >
                  <Text style={[rStyles.stageText, stage === st && rStyles.stageTextActive]}>
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            {stage === 'finalizado' ? (
              <View style={rStyles.finishedBox}>
                <View style={rStyles.checkCircle}>
                  <Text style={rStyles.checkMark}>✓</Text>
                </View>
                <Text style={rStyles.finishedTitle}>Serviço Finalizado</Text>
                <Text style={rStyles.finishedSub}>
                  Seu corte foi concluído com sucesso. Compartilhe sua avaliação!
                </Text>
                <Pressable onPress={() => setTab('rating')} style={rStyles.ctaWrap}>
                  <LinearGradient colors={['#2D8AF8', '#164DA8']} style={rStyles.cta}>
                    <Text style={rStyles.ctaText}>Avaliação e Feedback</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            ) : (
              <View style={rStyles.card}>
                <Text style={rStyles.shopNameDark}>Barbearia o Chefão</Text>
                <Text style={rStyles.shopSubDark}>Av Santos Dummont Aldeota · ★ 5.0 (24)</Text>
                {stage === 'aguardo' && (
                  <View style={rStyles.statusBanner}>
                    <Text style={rStyles.statusBannerText}>Duração · 50 Minutos</Text>
                  </View>
                )}
                {stage === 'processo' && (
                  <View style={rStyles.statusBanner}>
                    <Text style={rStyles.statusBannerText}>No processo (Em andamento) · 50 Minutos</Text>
                  </View>
                )}
                <View style={rStyles.actionRow}>
                  <Pressable onPress={onOpenMapsRoute} style={rStyles.actionBtn}>
                    <Text style={rStyles.actionBtnText}>Google Maps</Text>
                  </Pressable>
                  <Pressable onPress={onOpenMessages} style={rStyles.actionBtn}>
                    <Text style={rStyles.actionBtnText}>Mensagens</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        )}

        {tab === 'historico' && (
          <View style={rStyles.card}>
            <Text style={rStyles.shopNameDark}>Barbearia o Chefão – Corte Degradê + Barba</Text>
            <Text style={rStyles.shopSubDark}>Ter, 13 de Out · Presença Confirmada · $25</Text>
            <Pressable onPress={() => setTab('rating')} style={rStyles.ctaWrap}>
              <LinearGradient colors={['#2D8AF8', '#164DA8']} style={rStyles.cta}>
                <Text style={rStyles.ctaText}>Classificação e Revisão</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}

        {tab === 'precos' && (
          <View style={rStyles.card}>
            <Text style={rStyles.shopNameDark}>Tabela de Preços Diversificada</Text>
            <Text style={rStyles.shopSubDark}>Corte Degradê Navalhado — Padrão $20 · VIP $16</Text>
            <Text style={rStyles.shopSubDark}>Barba Terapia &amp; Navalha — Padrão $10 · VIP $8</Text>
            <Text style={rStyles.shopSubDark}>Combo o Chefão — Padrão $25 · VIP $20</Text>
          </View>
        )}

        {tab === 'perfis' && (
          <View style={rStyles.card}>
            <Text style={rStyles.shopNameDark}>Marcos Vinicius · Especialista Haircut</Text>
            <Text style={rStyles.shopSubDark}>Barbearia o Chefão · Aldeota · ★ 5.0 · Presença 99%</Text>
            <Pressable onPress={onOpenMapsRoute} style={rStyles.actionBtn}>
              <Text style={rStyles.actionBtnText}>Ver Rota no Maps</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const rStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  navyHeader: { backgroundColor: '#141E6B', paddingHorizontal: 20, paddingTop: 48, paddingBottom: 36, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navyHero: { backgroundColor: '#141E6B', padding: 20, paddingTop: 48, paddingBottom: 36, gap: 16 },
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  headerBrand: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  backWhite: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  heroShopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shopImg: { width: 52, height: 52, borderRadius: 12 },
  shopNameWhite: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  shopAddrWhite: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  sheet: { marginTop: -22, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#FFFFFF', padding: 20, gap: 16 },
  switcher: { flexDirection: 'row', backgroundColor: '#E8F1FF', borderRadius: 999, padding: 4, gap: 4 },
  switchBtn: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center' },
  switchBtnActive: { backgroundColor: '#FFFFFF' },
  switchText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  switchTextActive: { color: '#141E6B' },
  stagesRow: { flexDirection: 'row', gap: 6 },
  stagePill: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#EEF4FF', alignItems: 'center' },
  stagePillActive: { backgroundColor: '#141E6B' },
  stageText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  stageTextActive: { color: '#FFFFFF' },
  card: { borderRadius: 18, borderWidth: 1, borderColor: '#E5E7EB', padding: 16, gap: 10 },
  shopNameDark: { fontSize: 16, fontWeight: '700', color: '#141E6B' },
  shopSubDark: { fontSize: 12, color: '#64748B' },
  statusBanner: { backgroundColor: '#DCEBFF', padding: 10, borderRadius: 10 },
  statusBannerText: { fontSize: 12, fontWeight: '700', color: '#141E6B' },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, height: 40, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: '#141E6B' },
  finishedBox: { alignItems: 'center', gap: 12, paddingVertical: 20 },
  checkCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#1E5AF2', alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#FFFFFF', fontSize: 32, fontWeight: '900' },
  finishedTitle: { fontSize: 20, fontWeight: '700', color: '#141E6B' },
  finishedSub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  label: { fontSize: 14, fontWeight: '700', color: '#141E6B' },
  starRow: { flexDirection: 'row', gap: 8 },
  star: { fontSize: 28, color: '#CBD5E1' },
  starActive: { color: '#F59E0B' },
  textarea: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 14, padding: 12, minHeight: 88, textAlignVertical: 'top' },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  tagActive: { borderColor: '#141E6B', backgroundColor: '#EEF4FF' },
  tagText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  tagTextActive: { color: '#141E6B' },
  ctaWrap: { borderRadius: 12, overflow: 'hidden', width: '100%' },
  cta: { height: 48, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
```
