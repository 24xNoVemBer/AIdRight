import React, { Component, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createFlow, isCameraRegion, transition } from './src/app/flow';
import type { CheckId, FlowAction } from './src/app/flow';
import { createDemoSession } from './src/app/demo';
import type { DemoSession } from './src/app/demo';
import type { MockAction, SessionResult, SessionState } from './src/core';
import { CameraPreview, requestCameraPermission, setTrainingOrientation, useTrainingWakeLock,
  speakerTest, speak, stop as stopAudio, loadResults, saveResult, exportResult } from './src/platform';
import type { CameraStatus } from './src/platform';
import { PreparationScreen } from './src/ui/PreparationScreens';
import { TrainingScreen, ResultScreen, HistoryScreen } from './src/ui/TrainingScreens';
import { Button, SafetyNotice, textStyles } from './src/ui/Primitives';
import { colors } from './src/ui/tokens';

let sessionSequence = 0;
const newSessionId = () => `demo-${Date.now().toString(36)}-${++sessionSequence}`;

class AppBoundary extends Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <View style={styles.recovery}>
      <Text style={textStyles.title}>Không mở được bản mô phỏng</Text>
      <SafetyNotice /><Button label="Mở lại" onPress={() => this.setState({ failed: false })} />
    </View> : this.props.children;
  }
}

export default function App() {
  return <SafeAreaProvider><AppBoundary><Application /></AppBoundary></SafeAreaProvider>;
}

export function Application() {
  const [flow, setFlow] = useState(createFlow);
  const flowRef = useRef(flow); flowRef.current = flow;
  const [session, setSession] = useState<SessionState | null>(null);
  const driver = useRef<DemoSession | null>(null);
  const [active, setActive] = useState(Platform.OS === 'web' || AppState.currentState === 'active' || AppState.currentState == null);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraKey, setCameraKey] = useState(0);
  const [message, setMessage] = useState('');
  const [speakerStatus, setSpeakerStatus] = useState('');
  const [countdown, setCountdown] = useState<3 | 2 | 1>(3);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [history, setHistory] = useState<SessionResult[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [selectedResult, setSelectedResult] = useState<SessionResult | null>(null);
  const [recovered, setRecovered] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const permissionPending = useRef(false);
  const saved = useRef(new Set<string>());
  const mounted = useRef(true);
  const onboardingFinished = useRef(false);
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const cameraRegion = isCameraRegion(flow.screen);
  const trainingOrientation = cameraRegion || flow.screen === 'UI-04b';
  const result = selectedResult ?? session?.result ?? null;
  const navigate = useCallback((action: FlowAction) => setFlow(previous => transition(previous, action)), []);
  const showFailure = useCallback(() => { if (mounted.current) setMessage('Không thực hiện được thao tác. Bạn có thể thử lại hoặc dùng demo không camera.'); }, []);

  const updateSession = useCallback((next: SessionState) => {
    setSession(next);
    if (next.result) {
      setSelectedResult(next.result);
      setPlaying(false);
      setFlow(previous => previous.screen === 'training' ? transition(previous, { type: 'completed' }) : previous);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    let alive = true;
    loadResults().then(items => { if (alive) setHistory(current => {
      const merged = new Map(items.map(item => [item.sessionId, item]));
      current.forEach(item => merged.set(item.sessionId, item));
      return [...merged.values()].reverse();
    }); }).catch(() => { if (alive) setHistoryError('Không đọc được lịch sử cục bộ. Phiên mới vẫn hoạt động.'); });
    return () => { alive = false; mounted.current = false; driver.current?.setPlaying(false); void stopAudio().catch(() => {}); void setTrainingOrientation(false).catch(() => {}); };
  }, []);

  useEffect(() => {
    if (!session?.result || saved.current.has(session.result.sessionId)) return;
    const value = session.result;
    saved.current.add(value.sessionId);
    setHistory(items => [value, ...items.filter(item => item.sessionId !== value.sessionId)]);
    saveResult(value).catch(() => { if (mounted.current) setHistoryError('Chưa lưu được vào máy. Kết quả vẫn còn trong phiên này; hãy thử xuất JSON.'); });
  }, [session?.result]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', state => {
      const foreground = state === 'active';
      setActive(foreground);
      if (!foreground) {
        const current = driver.current;
        if (current && current.snapshot().status === 'running') updateSession(current.action({ type: 'pause', reason: 'background' }));
        navigate({ type: 'suspend' });
        void stopAudio().catch(() => {});
      }
    });
    return () => subscription.remove();
  }, [navigate, updateSession]);

  useEffect(() => { void setTrainingOrientation(active && trainingOrientation).catch(() => {
    if (mounted.current) setMessage('Chưa khóa được hướng màn hình. Hãy xoay máy ngang; bố cục vẫn điều chỉnh theo màn hình.');
  }); }, [active, trainingOrientation]);
  useTrainingWakeLock(active && cameraRegion && Platform.OS !== 'web', useCallback(() => {
    if (mounted.current) setMessage('Không giữ được màn hình sáng tự động. Hãy kiểm tra cài đặt khóa màn hình. Phiên mô phỏng vẫn hoạt động.');
  }, []));

  useEffect(() => {
    if (flow.screen === 'UI-04b' && landscape && active) navigate({ type: 'rotated' });
  }, [flow.screen, landscape, active, navigate]);

  useEffect(() => {
    if (flow.screen !== 'UI-04c' || !active) return;
    const generation = flow.generation;
    const timer = setTimeout(() => navigate({ type: 'resources-ready', generation }), 650);
    return () => clearTimeout(timer);
  }, [flow.screen, flow.generation, active, navigate]);

  useEffect(() => {
    if (flow.screen !== 'UI-05b' || !active || (!flow.cameraFree && cameraStatus !== 'ready')) return;
    const generation = flow.generation;
    const timer = setTimeout(() => navigate({ type: 'lock-ready', generation }), 2000);
    return () => clearTimeout(timer);
  }, [flow.screen, flow.generation, flow.cameraFree, cameraStatus, active, navigate]);

  useEffect(() => {
    if (flow.screen !== 'UI-06' || !active) return;
    const generation = flow.generation;
    const scenario = flow.scenario;
    let remaining = 3;
    setCountdown(3);
    const timer = setInterval(() => {
      if (flowRef.current.generation !== generation || flowRef.current.screen !== 'UI-06') return;
      remaining--;
      if (remaining > 0) setCountdown(remaining as 3 | 2 | 1);
      else {
        clearInterval(timer);
        const next = createDemoSession(scenario, { nowMs: () => performance.now(), wallTime: () => new Date().toISOString() });
        driver.current = next;
        setSelectedResult(null);
        setSession(next.start(newSessionId()));
        next.setPlaying(true); setPlaying(true);
        navigate({ type: 'countdown-done', generation });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [flow.screen, flow.generation, flow.scenario, active, navigate]);

  useEffect(() => {
    if (!active || !['training', 'interrupted'].includes(flow.screen)) return;
    const captured = driver.current;
    if (!captured) return;
    const sessionId = captured.snapshot().sessionId;
    const timer = setInterval(() => {
      if (driver.current !== captured || captured.snapshot().sessionId !== sessionId) return;
      try { updateSession(captured.tick()); } catch { captured.setPlaying(false); setPlaying(false); showFailure(); }
    }, 250);
    return () => clearInterval(timer);
  }, [active, flow.screen, updateSession, showFailure]);

  const guidanceKey = session ? `${session.sessionId}:${session.currentStepId}:${session.activeErrors.join(',')}:${session.pauseReasons.join(',')}` : '';
  useEffect(() => {
    if (!active || flow.screen !== 'training' || !session || session.status !== 'running') { void stopAudio().catch(() => {}); return; }
    const fatal = session.pauseReasons.some(reason => reason.startsWith('fatal:'));
    if (session.pauseReasons.length && !fatal) { void stopAudio().catch(() => {}); return; }
    const step = session.config.steps.find(item => item.id === session.currentStepId)?.name ?? '';
    const text = fatal ? 'Mô phỏng lỗi nguy hiểm. Phiên đang tạm dừng.'
      : session.activeErrors.length ? 'Cảnh báo mô phỏng. Chưa có nhận diện AI.' : `Bước mô phỏng: ${step}. Nội dung bản nháp.`;
    let alive = true;
    void speak(text, fatal ? 'fatal' : 'normal').catch(() => { if (alive) setMessage('Chưa phát được hướng dẫn âm thanh. Hãy đọc lời nhắc trên màn hình và thử loa.'); });
    return () => { alive = false; void stopAudio().catch(() => {}); };
  }, [guidanceKey, flow.screen, active]);

  useEffect(() => { if (recovered) { const timer = setTimeout(() => setRecovered(false), 4000); return () => clearTimeout(timer); } }, [recovered]);

  const onCameraStatus = useCallback((status: CameraStatus, detail?: string) => {
    setCameraStatus(status);
    const current = driver.current;
    if (current && current.snapshot().status === 'running' && !flowRef.current.cameraFree) {
      updateSession(current.action({ type: status === 'ready' ? 'resume' : 'pause', reason: 'camera' }));
    }
    if (['denied', 'unavailable', 'error'].includes(status)) {
      setMessage(status === 'denied' ? 'Camera chưa được cho phép. Hãy mở Cài đặt, thử lại hoặc chọn demo không camera.' : 'Camera chưa sẵn sàng. Hãy thử lại hoặc dùng demo không camera.');
      navigate({ type: 'suspend' });
    }
  }, [navigate, updateSession]);

  async function requestPermission() {
    if (permissionPending.current) return;
    permissionPending.current = true;
    const generation = flowRef.current.generation;
    try {
      const permission = await requestCameraPermission();
      if (!mounted.current) return;
      if (flowRef.current.generation === generation) {
        if (typeof permission.canAskAgain === 'boolean') {
          setCanAskAgain(permission.canAskAgain);
        }
        onboardingFinished.current = permission.granted;
        setMessage(permission.granted ? '' : (
          permission.canAskAgain === false
            ? 'Camera đã bị từ chối trong Cài đặt hệ thống. Hãy mở Cài đặt để bật lại, hoặc dùng bản mô phỏng không camera.'
            : 'Chưa có quyền camera. Có thể thử lại hoặc dùng bản mô phỏng không camera.'
        ));
      }
      navigate({ type: 'permission', granted: permission.granted, generation });
    } catch { if (mounted.current) { navigate({ type: 'permission', granted: false, generation }); showFailure(); } }
    finally { permissionPending.current = false; }
  }

  function cameraFreeDemo() {
    onboardingFinished.current = true;
    setMessage('Đang dùng mô phỏng không camera; không có nhận diện AI.');
    if (flowRef.current.screen === 'training') {
      setFlow(previous => ({ ...previous, cameraFree: true }));
      if (driver.current) updateSession(driver.current.action({ type: 'resume', reason: 'camera' }));
    } else navigate({ type: 'camera-free' });
  }

  function manual(action: MockAction) {
    const current = driver.current;
    if (!current || current.snapshot().status !== 'running') return;
    current.setPlaying(false); setPlaying(false);
    const wasFatal = current.snapshot().pauseReasons.some(reason => reason.startsWith('fatal:'));
    updateSession(current.action(action));
    if (wasFatal && action.type === 'error_cleared') setRecovered(true);
    else if (action.type !== 'error_cleared') setRecovered(false);
  }
  function home() {
    const current = driver.current;
    if (current && current.snapshot().status === 'running') updateSession(current.stop());
    driver.current = null; setSession(null); setSelectedResult(null); setPlaying(false); setControlsOpen(false);
    if (!onboardingFinished.current) setFlow(createFlow()); else navigate({ type: 'home' });
  }
  function openHistory() { setFlow(previous => ({ ...previous, screen: 'history', generation: previous.generation + 1 })); }
  function finish() {
    if (driver.current) updateSession(driver.current.stop());
    setFlow(previous => ({ ...previous, screen: 'results' }));
  }
  function continuePreparation() {
    switch (flow.screen) {
      case 'UI-04': case 'UI-10a': navigate({ type: 'prepared' }); break;
      case 'UI-04b': if (landscape) navigate({ type: 'rotated' }); break;
      case 'UI-04c': navigate({ type: 'resources-ready', generation: flow.generation }); break;
      case 'UI-05b': if (flow.cameraFree || cameraStatus === 'ready') navigate({ type: 'lock-ready', generation: flow.generation }); break;
    }
  }
  const demoProps = {
    state: session!, demoControlsOpen: controlsOpen, onToggleDemoControls: () => setControlsOpen(value => !value),
    recovered,
    onNext: () => manual({ type: 'next' }),
    onWarningStart: () => manual({ type: 'error_started', ruleId: 'demo_warning' }),
    onWarningClear: () => manual({ type: 'error_cleared', ruleId: 'demo_warning' }),
    onFatalStart: () => manual({ type: 'error_started', ruleId: 'demo_fatal' }),
    onFatalClear: () => manual({ type: 'error_cleared', ruleId: 'demo_fatal' }),
    onTrackingPause: () => manual({ type: 'pause', reason: 'tracking' }),
    onTrackingResume: () => manual({ type: 'resume', reason: 'tracking' }),
    onStop: () => { manual({ type: 'pause', reason: 'provider' }); navigate({ type: 'interrupt' }); },
    onContinue: () => { manual({ type: 'resume', reason: 'provider' }); navigate({ type: 'continue' }); },
    onFinish: finish, seizureDemo: flow.scenario === 'seizure',
  };

  let content: React.ReactNode;
  if (flow.screen === 'history') content = <HistoryScreen results={history} error={historyError} onHome={home} onSelect={value => {
    setSelectedResult(value); setFlow(previous => ({ ...previous, screen: 'results', scenario: value.moduleId.startsWith('seizure') ? 'seizure' : 'drowning' }));
  }} />;
  else if (flow.screen === 'results' && result) content = <ResultScreen result={result} seizureDemo={flow.scenario === 'seizure'} onRetry={() => {
    driver.current = null; setSession(null); setSelectedResult(null); setControlsOpen(false); setRecovered(false); setMessage(''); navigate({ type: 'retry' });
  }} onHome={home} onHistory={openHistory} onExport={() => { void exportResult(result).then(status => setMessage(status === 'unavailable' ? 'Chia sẻ JSON chưa hỗ trợ trên nền tảng này. Kết quả vẫn hiển thị trong lịch sử phiên.' : 'Đã mở bảng chia sẻ JSON.')).catch(showFailure); }} />;
  else if (flow.screen === 'completed') content = <ScrollView
    style={[styles.fill, styles.completedScreen]}
    contentContainerStyle={[styles.completedScrollContent, height > 600 && { justifyContent: 'center' }]}
    showsVerticalScrollIndicator={true}
    keyboardShouldPersistTaps="handled"
  >
    <View style={[styles.completedContentRow, !landscape && styles.completedContentCol]}>
      <View style={styles.completedTextCol}>
        <Text style={styles.completedHeroText}>Hoàn tất kịch bản mô phỏng!</Text>
        <Text style={styles.completedSubText}>Ngoài đời: ép tim tiếp cho đến khi nhân viên cấp cứu tới hoặc bé thở lại.</Text>
        <Text style={styles.completedMutedText}>✓ Hoàn tất mô phỏng · Kịch bản kỹ thuật đã kết thúc. Chưa đánh giá kỹ năng y khoa.</Text>
        <Text style={styles.completedPrompt}>Nhấn nút bên dưới để xem kết quả</Text>
        <View style={styles.completedButtonBox}>
          <Button label="Xem kết quả" onPress={() => navigate({ type: 'results' })} style={styles.whiteButton} textStyle={styles.whiteButtonText} />
        </View>
        <SafetyNotice compact />
      </View>
      <View style={styles.completedGraphicCol}>
        <View style={styles.completedCheckCircle}>
          <Text style={styles.completedCheckText}>✓</Text>
        </View>
      </View>
    </View>
  </ScrollView>;
  else if (flow.screen === 'interrupted' && session) content = <ScrollView
    style={[styles.fill, styles.interruptedScreen]}
    contentContainerStyle={[styles.interruptedScrollContent, height > 600 && { justifyContent: 'center' }]}
    showsVerticalScrollIndicator={true}
    keyboardShouldPersistTaps="handled"
  >
    <View style={styles.interruptedTextCol}>
      <Text style={styles.interruptedHeroText}>Phiên đã dừng</Text>
      <Text style={styles.interruptedSubText}>Phiên mô phỏng đang tạm dừng. Giữ nguyên bước hiện tại. Bạn có thể tiếp tục hoặc kết thúc mô phỏng.</Text>
    </View>
    <View style={styles.interruptedActionsRow}>
      <View style={styles.interruptedActionCell}>
        <Button label="Tiếp tục phiên" onPress={demoProps.onContinue} style={styles.largePrimaryAction} textStyle={styles.largeActionText} />
      </View>
      <View style={styles.interruptedActionCell}>
        <Button label="Kết thúc và xem kết quả" variant="secondary" onPress={finish} style={styles.largeGhostAction} textStyle={styles.largeGhostText} />
      </View>
    </View>
  </ScrollView>;
  else if (flow.screen === 'training' && session) content = <View style={styles.fill}>
    <View style={styles.playback}><Text style={styles.darkCaption}>{playing ? '▶ Kịch bản mô phỏng tự động' : 'Ⅱ Điều khiển kiểm thử thủ công'}</Text>
      <Button label={playing ? 'Tạm dừng kịch bản' : 'Chạy kịch bản demo'} variant="secondary" style={styles.playbackBtn} textStyle={styles.playbackBtnText} onPress={() => {
        const current = driver.current; if (!current) return; current.setPlaying(!current.isPlaying()); setPlaying(current.isPlaying());
      }} /></View>
    {session.pauseReasons.includes('background') ? <Button label="Tiếp tục sau khi quay lại" onPress={() => manual({ type: 'resume', reason: 'background' })} /> : null}
    {recovered ? <Text style={styles.recovered}>✓ Đã sửa trong mô phỏng · Tiếp tục đúng bước trước</Text> : null}
    <TrainingScreen {...demoProps} />
  </View>;
  else content = <PreparationScreen screen={flow.screen as React.ComponentProps<typeof PreparationScreen>['screen']}
    message={message} speakerStatus={speakerStatus} countdown={flow.screen === 'UI-06' ? countdown : null}
    isLandscape={landscape} preparing={flow.screen === 'UI-04c' || flow.screen === 'UI-05b'}
    checks={{ shoulders: flow.checks.shoulders, doll: flow.checks.doll, light: flow.checks.lighting }}
    canAskAgain={canAskAgain}
    onStart={() => { setMessage(''); navigate({ type: 'start' }); }} onRequestCamera={() => void requestPermission()} onRetryCamera={() => void requestPermission()}
    onOpenSettings={() => { void Linking.openSettings().catch(showFailure); }}
    onCameraFreeDemo={cameraFreeDemo} onChooseScenario={scenario => { setMessage(''); navigate({ type: 'choose', scenario }); }}
    onContinue={continuePreparation} onBack={() => { setMessage(''); navigate({ type: 'back' }); }} onOpenHistory={openHistory} onOpenFuture={() => navigate({ type: 'future' })}
    onSpeakerTest={() => { setSpeakerStatus('Đang thử loa…'); void speakerTest().then(() => setSpeakerStatus('Đã phát âm thử. Hãy xác nhận bạn nghe được trên thiết bị.')).catch(() => setSpeakerStatus('Chưa phát được âm. Kiểm tra âm lượng hoặc thử lại.')); }}
    onToggleCheck={key => { const id: CheckId = key === 'light' ? 'lighting' : key; navigate({ type: 'check', id, checked: !flow.checks[id] }); }}
    scenario={flow.scenario} />;

  return <SafeAreaView style={[styles.fill, { backgroundColor: cameraRegion ? colors.training : colors.menu }]} edges={cameraRegion ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']}>
    <StatusBar style={cameraRegion ? 'light' : 'dark'} hidden={cameraRegion && Platform.OS !== 'web'} />
    <View pointerEvents="none" style={StyleSheet.absoluteFill}><CameraPreview key={cameraKey} enabled={active && cameraRegion && !flow.cameraFree} onStatus={onCameraStatus} /></View>
    <View style={[styles.disclosure, cameraRegion && styles.disclosureDark]}><Text style={cameraRegion ? styles.darkCaption : styles.caption}>MÔ PHỎNG · DRAFT · Chưa có nhận diện AI{flow.cameraFree ? ' · Không camera' : ''}</Text></View>
    {message && flow.screen !== 'UI-04c' ? <View style={styles.notice}><Text style={styles.noticeCaption}>{message}</Text><Button label="Đóng thông báo" variant="quiet" onPress={() => setMessage('')} /></View> : null}
    {cameraRegion && !flow.cameraFree && ['denied', 'error', 'unavailable'].includes(cameraStatus) ? <View style={styles.notice}>
      <Button label="Thử lại camera" onPress={() => setCameraKey(value => value + 1)} /><Button label="Demo không cần camera" onPress={cameraFreeDemo} variant="secondary" />
      <Button label="Mở Cài đặt" variant="quiet" onPress={() => { void Linking.openSettings().catch(showFailure); }} />
    </View> : null}
    {content}
    {flow.screen === 'UI-04b' && Platform.OS === 'web' && !landscape ? <Button label="Tiếp tục ở chế độ dọc (demo web)" onPress={() => navigate({ type: 'rotated' })} /> : null}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 }, recovery: { flex: 1, backgroundColor: colors.menu, justifyContent: 'center', padding: 24, gap: 16 },
  disclosure: { paddingHorizontal: 16, paddingVertical: 2, backgroundColor: colors.menu, alignItems: 'center' }, disclosureDark: { backgroundColor: 'rgba(11,18,32,0.85)' },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 16 }, darkCaption: { color: colors.onDark, fontSize: 13, lineHeight: 18 },
  notice: { padding: 8, gap: 4, backgroundColor: '#FFF3D6' },
  noticeCaption: { color: '#334155', fontSize: 12, lineHeight: 16 },
  playback: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12, paddingVertical: 2, backgroundColor: 'rgba(11,18,32,0.85)' },
  playbackBtn: { minHeight: 44, height: 44, paddingHorizontal: 12, paddingVertical: 0 },
  playbackBtnText: { fontSize: 13, fontWeight: '700' },
  recovered: { color: colors.positive, backgroundColor: colors.training, padding: 8, fontWeight: '700' },
  // UI-11a Completion Presentation
  completedScreen: {
    backgroundColor: colors.brand, // #0A7C6D: 5.18:1 contrast on white, preserving 172° brand hue
  },
  completedScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  completedContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  completedContentCol: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 16,
  },
  completedTextCol: {
    flex: 2,
    gap: 8,
  },
  completedHeroText: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  completedSubText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  completedMutedText: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 17,
  },
  completedPrompt: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
  },
  completedButtonBox: {
    marginTop: 4,
    maxWidth: 240,
  },
  whiteButton: {
    backgroundColor: '#FFFFFF',
    minHeight: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  whiteButtonText: {
    color: colors.brand, // #0A7C6D: 5.10:1 contrast against #FFFFFF
    fontSize: 16,
    fontWeight: '800',
  },
  completedGraphicCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedCheckCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedCheckText: {
    color: '#FFFFFF',
    fontSize: 52,
    fontWeight: '900',
  },

  // UI-11c Interrupted Presentation
  interruptedScreen: {
    backgroundColor: '#0B1220',
  },
  interruptedScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  interruptedTextCol: {
    gap: 12,
    maxWidth: 700,
  },
  interruptedHeroText: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
  },
  interruptedSubText: {
    color: '#CBD5E1',
    fontSize: 16,
    lineHeight: 24,
  },
  interruptedActionsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
  },
  interruptedActionCell: {
    flex: 1,
  },
  largePrimaryAction: {
    backgroundColor: '#0F9D8A',
    minHeight: 52,
    borderRadius: 14,
  },
  largeActionText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  largeGhostAction: {
    backgroundColor: 'transparent',
    borderColor: '#64748B',
    borderWidth: 2,
    minHeight: 52,
    borderRadius: 14,
  },
  largeGhostText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
});
