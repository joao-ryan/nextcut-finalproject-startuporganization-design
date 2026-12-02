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
import { useSignIn, useSignUp } from '@clerk/clerk-expo';

export function AuthFlowScreen({ onSuccess }: { onSuccess: () => void }) {
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();

  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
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
    if (!signUpLoaded) return;
    setError(null);
    try {
      const [firstName, ...rest] = fullName.trim().split(' ');
      await signUp.create({
        emailAddress: email.trim(),
        password,
        firstName,
        lastName: rest.join(' ') || undefined,
      });
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setMode('otp');
    } catch {
      setError('Não foi possível criar sua conta.');
    }
  };

  const handleVerifyOtp = async () => {
    if (!signUpLoaded) return;
    setError(null);
    try {
      const res = await signUp.attemptEmailAddressVerification({ code: otpCode });
      if (res.status === 'complete' && res.createdSessionId) {
        await setSignUpActive({ session: res.createdSessionId });
        onSuccess();
      }
    } catch {
      setError('Código inválido. Tente novamente.');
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

      {mode === 'otp' && (
        <View style={authStyles.sheetFlat}>
          <Text style={authStyles.title}>Autenticação</Text>
          <Text style={authStyles.subtitle}>
            Use o código de autenticação que enviaremos para seu email
          </Text>
          {error && <Text style={authStyles.error}>{error}</Text>}
          <TextInput
            style={authStyles.otpInput}
            placeholder="000000"
            value={otpCode}
            onChangeText={setOtpCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <Pressable onPress={handleVerifyOtp} style={authStyles.btnWrap}>
            <LinearGradient colors={['#2D8AF8', '#1B47A8']} style={authStyles.btn}>
              <Text style={authStyles.btnText}>Enviar</Text>
            </LinearGradient>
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
  otpInput: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#232B6B',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 8,
  },
  btnWrap: { borderRadius: 10, overflow: 'hidden', marginTop: 8 },
  btn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  linkText: { textAlign: 'center', fontSize: 13, color: '#1E5AF2', fontWeight: '600', marginTop: 8 },
  error: { color: '#B91C1C', fontSize: 12, fontWeight: '500' },
});
```
```
