import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { SessionResult, SessionState, TimelineEntry } from '../core';
import { Button, SafetyNotice } from './Primitives';
import { colors, radii, spacing, typography } from './tokens';

type Action = () => void;

export interface TrainingScreenProps {
  state: SessionState;
  demoControlsOpen: boolean;
  seizureDemo?: boolean;
  recovered?: boolean;
  onToggleDemoControls: Action;
  onNext: Action;
  onWarningStart: Action;
  onWarningClear: Action;
  onFatalStart: Action;
  onFatalClear: Action;
  onTrackingPause: Action;
  onTrackingResume: Action;
  onStop: Action;
  onContinue: Action;
  onFinish: Action;
}

export interface ResultScreenProps {
  result: SessionResult;
  seizureDemo?: boolean;
  onRetry: Action;
  onHome: Action;
  onExport: Action;
  onHistory: Action;
}

export interface HistoryScreenProps {
  results: readonly SessionResult[];
  error?: string | null;
  onSelect: (result: SessionResult) => void;
  onHome: Action;
}

const duration = (ms: number) =>
  `${Math.floor(ms / 60000).toString().padStart(2, '0')}:${Math.floor((ms / 1000) % 60)
    .toString()
    .padStart(2, '0')}`;

const eventLabel: Record<TimelineEntry['type'], string> = {
  session_started: 'Bắt đầu phiên',
  step_completed: 'Hoàn tất bước mô phỏng',
  error_started: 'Bắt đầu lỗi mô phỏng',
  error_cleared: 'Đã xác nhận sửa lỗi mô phỏng',
  paused: 'Tạm dừng',
  resumed: 'Tiếp tục',
  input_rejected: 'Dữ liệu không hợp lệ',
  progress_rejected: 'Không thể tiến bước',
  finalized: 'Kết thúc phiên',
};

function Timeline({ entries, dark = false }: { entries: readonly TimelineEntry[]; dark?: boolean }) {
  return (
    <View style={styles.group}>
      <Text style={dark ? styles.darkHeading : styles.heading}>Nhật ký phiên</Text>
      {entries.map((entry, i) => (
        <Text key={`${entry.elapsedMs}-${i}`} style={dark ? styles.darkCaptionText : styles.text}>
          {duration(entry.elapsedMs)} · {eventLabel[entry.type]}
          {entry.stepId ? ` · ${entry.stepId}` : ''}
          {entry.ruleId ? ` · ${entry.ruleId}` : ''}
          {entry.reason ? ` · ${entry.reason}` : ''}
        </Text>
      ))}
    </View>
  );
}

function Metrics({ dark = false }: { dark?: boolean }) {
  return (
    <View style={styles.metricsRow}>
      {['Số lần', 'Nhịp', 'Độ sâu'].map(label => (
        <View key={label} style={styles.metricCell}>
          <Text style={dark ? styles.darkCaptionText : styles.mutedText}>{label}</Text>
          <Text style={dark ? styles.darkMetricVal : styles.lightMetricVal}>Chưa đo</Text>
        </View>
      ))}
    </View>
  );
}

function Notice({
  text,
  tone,
}: {
  text: string;
  tone: 'fatal' | 'warning' | 'tracking' | 'recovered';
}) {
  const borderTone =
    tone === 'fatal'
      ? colors.fatal
      : tone === 'warning'
      ? colors.warning
      : tone === 'tracking'
      ? '#7DD3FC'
      : colors.positive;
  return (
    <View style={[styles.noticeBadge, { borderColor: borderTone }]}>
      <Text style={styles.noticeBadgeText}>{text}</Text>
    </View>
  );
}

/** Graphic for Step 1: Vỗ vai gọi to (Figma UI-07a, Node 26:2) */
function Step1Graphic() {
  return (
    <View style={styles.graphicBox}>
      <View style={styles.dollFigureContainer}>
        <View style={styles.dollHead} />
        <View style={styles.dollTorso} />
        {/* Cyan tapping hands */}
        <View style={styles.tapHandLeft} />
        <View style={styles.tapHandRight} />
      </View>
      <Text style={styles.graphicCaption}>Đặt hai tay lên vai búp bê</Text>
    </View>
  );
}

/** Graphic for Step 2: Gọi 115 5s ring (Figma UI-07b, Node 27:2) */
function Step2Graphic() {
  return (
    <View style={styles.graphicBox}>
      <View style={styles.countdownRing}>
        <Text style={styles.countdownRingNumber}>5</Text>
      </View>
      <Text style={styles.graphicCaption}>Đếm ngược mô phỏng</Text>
    </View>
  );
}

/** Graphic for Step 3: Ngửa đầu nâng cằm (Figma UI-07c, Node 28:2) */
function Step3Graphic() {
  return (
    <View style={styles.graphicBox}>
      <View style={styles.airwayDiagram}>
        <View style={styles.airwayBody} />
        <View style={styles.airwayHead} />
        <View style={styles.airwayForeheadHand} />
        <View style={styles.airwayChinHand} />
      </View>
      <View style={styles.inlineCheckRow}>
        <View style={styles.dotWaiting}>
          <Text style={styles.dotWaitingText}>…</Text>
        </View>
        <Text style={styles.graphicCaption}>Đang chờ đầu ngửa</Text>
      </View>
    </View>
  );
}

/** Graphic for Step 4: 5 hơi thổi đầu (Figma UI-07d, Node 29:2) */
function Step4Graphic() {
  return (
    <View style={styles.graphicBox}>
      <Text style={styles.panelSmallLabel}>Hơi thổi</Text>
      <Text style={styles.panelBigCount}>
        —<Text style={styles.panelCountTotal}> / 5</Text>
      </Text>
      <View style={styles.breathDotsRow}>
        <View style={[styles.breathDot, styles.breathDotPending]} />
        <View style={[styles.breathDot, styles.breathDotPending]} />
        <View style={[styles.breathDot, styles.breathDotPending]} />
        <View style={[styles.breathDot, styles.breathDotPending]} />
        <View style={[styles.breathDot, styles.breathDotPending]} />
      </View>
      <Text style={styles.graphicCaption}>Chưa đo</Text>
    </View>
  );
}

/** CPR Tachometer for Step 5 (Figma UI-07 Node 30:2 & UI-08 Node 31:2) */
function CprTachometer({
  isWarning = false,
}: {
  isWarning?: boolean;
  pressCount?: number;
  bpm?: number;
}) {
  return (
    <View style={styles.tachometerContainer}>
      <Text style={styles.panelSmallLabel}>Lần ép</Text>
      <Text style={styles.panelBigCount}>
        —<Text style={styles.panelCountTotal}> / 30</Text>
      </Text>
      <View style={styles.panelDivider} />
      <View style={styles.bpmHeaderRow}>
        <Text style={styles.panelSmallLabel}>Nhịp ép /phút</Text>
        <Text style={[styles.bpmStatusTag, { color: '#94A3B8' }]}>
          Chưa đo
        </Text>
      </View>
      <Text style={[styles.bpmValue, { color: colors.white }]}>—</Text>
      <View style={styles.gaugeTrack}>
        <View style={styles.gaugeZone} />
      </View>
      <View style={styles.gaugeScale}>
        <Text style={styles.gaugeScaleText}>80</Text>
        <Text style={styles.gaugeScaleText}>100–120</Text>
        <Text style={styles.gaugeScaleText}>140</Text>
      </View>
    </View>
  );
}

function CommonDemoControls({
  state,
  p,
}: {
  state: SessionState;
  p: TrainingScreenProps;
}) {
  return (
    <ScrollView style={styles.demoDrawer} contentContainerStyle={styles.demoDrawerContent}>
      <Text style={styles.darkCaptionText}>Chỉ tạo sự kiện mô phỏng; không đo thao tác.</Text>
      <Button
        label="Bước tiếp theo (mô phỏng)"
        onPress={p.onNext}
        disabled={state.pauseReasons.length > 0 || state.currentStepId === null}
      />
      <Button label="Bắt đầu cảnh báo mô phỏng" onPress={p.onWarningStart} />
      <Button label="Xóa cảnh báo mô phỏng" onPress={p.onWarningClear} />
      <Button label="Bắt đầu lỗi nghiêm trọng mô phỏng" onPress={p.onFatalStart} />
      <Button label="Xác nhận đã sửa lỗi mô phỏng" onPress={p.onFatalClear} />
      <Button label="Mô phỏng mất theo dõi" onPress={p.onTrackingPause} />
      <Button label="Khôi phục theo dõi mô phỏng" onPress={p.onTrackingResume} />
      <Button label="Kết thúc mô phỏng" onPress={p.onFinish} variant="secondary" />
      <Timeline entries={state.timeline} dark />
    </ScrollView>
  );
}

export function TrainingScreen(p: TrainingScreenProps) {
  const { state } = p;
  const { width, height } = useWindowDimensions();
  const stepIndex = state.config.steps.findIndex(step => step.id === state.currentStepId);
  const step = state.config.steps[stepIndex];
  const stepCount = state.config.steps.length;
  const currentStepNum = stepIndex >= 0 ? stepIndex + 1 : stepCount;

  const fatal =
    state.activeErrors.some(id =>
      state.config.rules.some(rule => rule.id === id && rule.severity === 'fatal')
    ) || state.pauseReasons.some(r => r.startsWith('fatal:'));
  const warning = state.activeErrors.some(id =>
    state.config.rules.some(rule => rule.id === id && rule.severity === 'warning')
  );
  const trackingLost = state.pauseReasons.includes('tracking');
  const otherPauses = state.pauseReasons.filter(
    reason => !reason.startsWith('fatal:') && reason !== 'tracking'
  );

  const cleared = [...state.timeline]
    .reverse()
    .find(
      entry =>
        entry.type === 'error_cleared' &&
        state.config.rules.some(rule => rule.id === entry.ruleId && rule.severity === 'fatal')
    );
  const recovered =
    (Boolean(p.recovered) && !fatal) ||
    (!fatal && cleared !== undefined && state.elapsedMs - cleared.elapsedMs < 4000);
  const landscape = width > height;
  const isCompactLandscape = landscape && height <= 420;

  // 1. Recovered Overlay (UI-09b, Node 34:2)
  if (recovered) {
    return (
      <View style={[styles.fullscreenFill, styles.recoveredScreen]}>
        <View style={[styles.hudTopBar, isCompactLandscape && styles.hudTopBarCompact]}>
          <Text style={styles.hudTopBarText}>
            Bước {currentStepNum}/{stepCount} · <Text style={styles.hudStepName}>{step?.name ?? 'Ép tim'}</Text>
          </Text>
          <Text style={styles.hudTopBarMuted}>Đã tập {duration(state.elapsedMs)}</Text>
        </View>

        <View style={styles.noticeContainer}>
          {warning && <Notice tone="warning" text="▲ Cảnh báo mô phỏng" />}
          {trackingLost && <Notice tone="tracking" text="◆ Mất theo dõi · Đã tạm dừng" />}
          {otherPauses.map(reason => (
            <Notice key={reason} tone="tracking" text={`◆ Tạm dừng · ${reason}`} />
          ))}
          <Notice
            tone="recovered"
            text={
              state.pauseReasons.length
                ? '✓ Đã sửa lỗi mô phỏng · Còn lý do tạm dừng'
                : '✓ Đã sửa lỗi mô phỏng · Tiếp tục'
            }
          />
        </View>

        <ScrollView
          style={styles.contentScrollView}
          contentContainerStyle={[
            styles.trainingBody,
            landscape ? styles.rowLayout : styles.colLayout,
            styles.contentScrollContainer,
          ]}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.promptArea}>
            <Text style={[styles.heroText, isCompactLandscape && styles.heroTextCompact]}>Tốt!</Text>
            <Text style={[styles.heroSubtitle, isCompactLandscape && styles.heroSubtitleCompact]}>
              Tiếp tục bước {currentStepNum}
            </Text>
            {warning ? (
              <Text style={styles.recoveryWarningNotice}>
                ▲ Lưu ý: Cảnh báo nhịp ép vẫn đang hoạt động. Giữ nhịp 100–120 lần/phút.
              </Text>
            ) : null}
            <Text style={[styles.heroExplanation, isCompactLandscape && styles.heroExplanationCompact]}>
              Đã xác nhận sửa lỗi mô phỏng thủ công. Tiếp tục đúng bước đang tập.
            </Text>
          </View>
          <View style={styles.sideGraphicArea}>
            <View style={[styles.giantCircleBadge, isCompactLandscape && styles.giantCircleBadgeCompact]}>
              <Text style={[styles.giantCircleCheck, isCompactLandscape && styles.giantCircleCheckCompact]}>✓</Text>
            </View>
          </View>
        </ScrollView>
        <View style={[styles.footerBarDark, isCompactLandscape && styles.footerBarDarkCompact]}>
          <Text style={styles.footerLightGreen}>Tự chuyển lại phiên tập (sau 4s)</Text>
          <Text style={styles.footerLightGreen}>Lỗi vẫn được ghi trong kết quả</Text>
        </View>
        <View style={styles.controlsRow}>
          <View style={styles.controlCell}>
            <Button
              label="Điều khiển thử nghiệm nội bộ"
              onPress={p.onToggleDemoControls}
              variant="secondary"
              style={landscape ? styles.landscapeControlBtn : undefined}
            />
          </View>
          <View style={styles.stopCell}>
            <Button
              label="Dừng phiên"
              onPress={p.onStop}
              variant="secondary"
              style={landscape ? styles.landscapeControlBtn : undefined}
            />
          </View>
        </View>
        {p.demoControlsOpen && <CommonDemoControls state={state} p={p} />}
      </View>
    );
  }

  // 2. Fatal Error Overlay (UI-09 Node 33:2 / UI-10 Node 35:2)
  if (fatal) {
    const isSeizure = p.seizureDemo || state.config.moduleId.startsWith('seizure');
    return (
      <View style={[styles.fullscreenFill, styles.fatalScreen]}>
        <View style={[styles.hudTopBar, styles.fatalTopBar, isCompactLandscape && styles.hudTopBarCompact]}>
          <Text style={styles.hudTopBarText}>
            ⏸ {isSeizure ? 'CO GIẬT · BẢN DEMO · TẠM DỪNG' : 'TẠM DỪNG · LỖI NGUY HIỂM'}
          </Text>
          <Text style={styles.hudTopBarMuted}>
            {isSeizure
              ? `Thời gian ${duration(state.elapsedMs)}`
              : <>Bước {currentStepNum}/{stepCount} · <Text style={styles.hudStepName}>{step?.name ?? ''}</Text></>}
          </Text>
        </View>

        {/* Notice block rendering all active errors and pauses */}
        <View style={styles.noticeContainer}>
          {warning && <Notice tone="warning" text="▲ Cảnh báo mô phỏng" />}
          <Notice tone="fatal" text="■ Lỗi nghiêm trọng mô phỏng · Đã tạm dừng" />
          {trackingLost && <Notice tone="tracking" text="◆ Mất theo dõi · Đã tạm dừng" />}
          {otherPauses.map(reason => (
            <Notice key={reason} tone="tracking" text={`◆ Tạm dừng · ${reason}`} />
          ))}
        </View>

        <ScrollView
          style={styles.contentScrollView}
          contentContainerStyle={[
            styles.trainingBody,
            landscape ? styles.rowLayout : styles.colLayout,
            styles.contentScrollContainer,
          ]}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.promptArea}>
            <Text style={[styles.heroText, isCompactLandscape && styles.heroTextCompact]}>{isSeizure ? 'BỎ THÌA RA!' : 'ĐẶT XUỐNG!'}</Text>
            <Text style={[styles.heroSubtitle, isCompactLandscape && styles.heroSubtitleCompact]}>
              {isSeizure
                ? 'Không nhét gì vào miệng người co giật.'
                : 'Đặt bé nằm ngửa trên sàn để tập tiếp.'}
            </Text>
            <Text style={[styles.heroExplanation, isCompactLandscape && styles.heroExplanationCompact]}>
              {isSeizure
                ? 'Dẹp vật cứng xung quanh. Trường hợp khẩn cấp: gọi 115 ngay.'
                : stepIndex < 4
                ? 'Đừng vác chạy, đừng dốc ngược. Bé cần được thổi ngạt ngay.'
                : 'Đừng vác chạy, đừng dốc ngược. Bé cần được ép tim ngay.'}
            </Text>
          </View>
          <View style={styles.sideGraphicArea}>
            <View style={[styles.giantCircleBadge, isCompactLandscape && styles.giantCircleBadgeCompact]}>
              <Text style={[styles.giantCircleExclamation, isCompactLandscape && styles.giantCircleExclamationCompact]}>!</Text>
            </View>
          </View>
        </ScrollView>
        <View style={[styles.footerBarDark, styles.fatalFooterBar, isCompactLandscape && styles.footerBarDarkCompact]}>
          <Text style={styles.footerLightRed}>
            {isSeizure ? 'Tình huống khẩn cấp · Đã tạm dừng phiên' : 'Tình huống nguy hiểm · Đã tạm dừng phiên'}
          </Text>
          <Text style={styles.footerLightRed}>
            Xác nhận sửa lỗi mô phỏng thủ công để tiếp tục
          </Text>
        </View>
        <View style={styles.controlsRow}>
          <View style={styles.controlCell}>
            <Button
              label="Điều khiển thử nghiệm nội bộ"
              onPress={p.onToggleDemoControls}
              variant="secondary"
              style={landscape ? styles.landscapeControlBtn : undefined}
            />
          </View>
          <View style={styles.stopCell}>
            <Button
              label="Dừng phiên"
              onPress={p.onStop}
              variant="secondary"
              style={landscape ? styles.landscapeControlBtn : undefined}
            />
          </View>
        </View>
        {p.demoControlsOpen && <CommonDemoControls state={state} p={p} />}
      </View>
    );
  }

  // 3. Tracking Loss Overlay (UI-08b, Node 32:2)
  if (trackingLost) {
    return (
      <View style={[styles.fullscreenFill, styles.trackingScreen]}>
        <View style={[styles.hudTopBar, styles.trackingTopBar, isCompactLandscape && styles.hudTopBarCompact]}>
          <Text style={styles.hudTopBarText}>⏸ TẠM DỪNG</Text>
          <Text style={styles.hudTopBarMuted}>
            Bước {currentStepNum}/{stepCount} · <Text style={styles.hudStepName}>{step?.name ?? ''}</Text>
          </Text>
        </View>

        {/* Notice block */}
        <View style={styles.noticeContainer}>
          {warning && <Notice tone="warning" text="▲ Cảnh báo mô phỏng" />}
          <Notice tone="tracking" text="◆ Mất theo dõi · Đã tạm dừng" />
          {otherPauses.map(reason => (
            <Notice key={reason} tone="tracking" text={`◆ Tạm dừng · ${reason}`} />
          ))}
        </View>

        <ScrollView
          style={styles.contentScrollView}
          contentContainerStyle={[styles.trackingBody, styles.contentScrollContainer]}
          showsVerticalScrollIndicator={true}
        >
          <Text style={[styles.heroTextTracking, isCompactLandscape && styles.heroTextTrackingCompact]}>Đưa búp bê vào khung hình</Text>
          <Text style={[styles.heroSubtitleTracking, isCompactLandscape && styles.heroSubtitleTrackingCompact]}>
            Tạm dừng theo dõi mô phỏng. Hãy đưa búp bê vào lại khung hình.
          </Text>
          <Text style={[styles.heroExplanationTracking, isCompactLandscape && styles.heroExplanationTrackingCompact]}>
            Điều chỉnh máy và góc nhìn để tiếp tục phiên.
          </Text>
        </ScrollView>
        <View style={styles.controlsRow}>
          <View style={styles.controlCell}>
            <Button
              label="Điều khiển thử nghiệm nội bộ"
              onPress={p.onToggleDemoControls}
              variant="secondary"
              style={landscape ? styles.landscapeControlBtn : undefined}
            />
          </View>
          <View style={styles.stopCell}>
            <Button
              label="Dừng phiên"
              onPress={p.onStop}
              variant="secondary"
              style={landscape ? styles.landscapeControlBtn : undefined}
            />
          </View>
        </View>
        {p.demoControlsOpen && <CommonDemoControls state={state} p={p} />}
      </View>
    );
  }

  // 4. Normal Running / Warning Training (UI-07a, 07b, 07c, 07d, 07, 08)
  const isCheckStep = step?.id === 'check';
  const isCallStep = step?.id === 'call';
  const isAirwayStep = step?.id === 'airway';
  const isBreathsStep = step?.id === 'breaths';
  const isCycleStep = step?.id === 'cycle';

  return (
    <View style={[styles.fullscreenFill, warning && styles.warningBorderContainer]}>
      {/* Top HUD Bar */}
      <View style={[styles.hudTopBar, isCompactLandscape && styles.hudTopBarCompact]}>
        <Text style={styles.hudTopBarText}>
          Bước {currentStepNum}/{stepCount} · <Text style={styles.hudStepName}>{step?.name ?? ''}</Text>
        </Text>
        <Text style={styles.hudTopBarMuted}>Đã tập {duration(state.elapsedMs)}</Text>
      </View>

      {/* Notice Block */}
      {(warning || otherPauses.length > 0) && (
        <View style={styles.noticeContainer}>
          {warning && <Notice tone="warning" text="▲ Cảnh báo mô phỏng" />}
          {otherPauses.map(reason => (
            <Notice key={reason} tone="tracking" text={`◆ Tạm dừng · ${reason}`} />
          ))}
        </View>
      )}

      {/* Main Training Area with ~2m Training Hierarchy wrapped in ScrollView */}
      <ScrollView
        style={styles.contentScrollView}
        contentContainerStyle={[
          styles.trainingBody,
          landscape ? styles.rowLayout : styles.colLayout,
          styles.contentScrollContainer,
        ]}
        showsVerticalScrollIndicator={true}
      >
        {/* Left Side: Large readable prompt at 2m distance */}
        <View style={styles.promptArea}>
          {warning ? (
            <>
              <Text style={styles.warningStateTag}>▲ Cảnh báo mô phỏng</Text>
              <Text style={[styles.warningHeroPrompt, isCompactLandscape && styles.heroPromptCompact]}>Ép theo nhịp!</Text>
              <Text style={[styles.warningPromptSub, isCompactLandscape && styles.promptSubCompact]}>Ép theo tiếng bíp. Giữ nhịp 100–120 lần/phút.</Text>
            </>
          ) : isCheckStep ? (
            <>
              <Text style={[styles.heroPrompt, isCompactLandscape && styles.heroPromptCompact]}>Vỗ vai,{'\n'}gọi to</Text>
              <Text style={[styles.promptSub, isCompactLandscape && styles.promptSubCompact]}>“Bé ơi, bé có sao không?”</Text>
            </>
          ) : isCallStep ? (
            <>
              <Text style={[styles.heroPrompt, isCompactLandscape && styles.heroPromptCompact]}>Gọi 115,{'\n'}bật loa ngoài</Text>
              <Text style={[styles.promptSub, isCompactLandscape && styles.promptSubCompact]}>
                Đang tập nên không cần gọi thật. Hãy nói to “Gọi 115!” rồi làm tiếp.
              </Text>
            </>
          ) : isAirwayStep ? (
            <>
              <Text style={[styles.heroPrompt, isCompactLandscape && styles.heroPromptCompact]}>Ngửa đầu,{'\n'}nâng cằm</Text>
              <Text style={[styles.promptSub, isCompactLandscape && styles.promptSubCompact]}>Một tay đặt trên trán, hai ngón tay nâng cằm.</Text>
            </>
          ) : isBreathsStep ? (
            <>
              <Text style={[styles.heroPrompt, isCompactLandscape && styles.heroPromptCompact]}>Thổi 5 hơi</Text>
              <Text style={[styles.promptSub, isCompactLandscape && styles.promptSubCompact]}>Giữ đầu ngửa trong lúc thổi.</Text>
            </>
          ) : isCycleStep ? (
            <>
              <Text style={styles.cycleStateTag}>Chu kỳ mô phỏng</Text>
              <Text style={[styles.heroPrompt, isCompactLandscape && styles.heroPromptCompact]}>Ép tim,{'\n'}thổi ngạt</Text>
              <Text style={[styles.promptSub, isCompactLandscape && styles.promptSubCompact]}>Ép theo nhịp 100–120 lần/phút theo hướng dẫn.</Text>
            </>
          ) : (
            <>
              <Text style={[styles.heroPrompt, isCompactLandscape && styles.heroPromptCompact]}>
                {p.seizureDemo ? 'Co giật – demo một lỗi' : (step?.name ? '' : 'Hoàn tất mô phỏng')}
              </Text>
              <Text style={[styles.promptSub, isCompactLandscape && styles.promptSubCompact]}>Theo dõi thao tác trên camera.</Text>
            </>
          )}

          <Text style={[styles.progressSummary, isCompactLandscape && styles.progressSummaryCompact]}>
            Tiến độ mô phỏng: {state.completedStepIds.length} / {stepCount}
          </Text>
        </View>

        {/* Right Side: Step-specific HUD panel */}
        <View style={styles.hudPanelContainer}>
          {warning ? (
            <CprTachometer isWarning />
          ) : isCheckStep ? (
            <Step1Graphic />
          ) : isCallStep ? (
            <Step2Graphic />
          ) : isAirwayStep ? (
            <Step3Graphic />
          ) : isBreathsStep ? (
            <Step4Graphic />
          ) : isCycleStep ? (
            <CprTachometer />
          ) : (
            <Metrics dark />
          )}
        </View>
      </ScrollView>

      {/* Bottom Large Reachable Controls */}
      <View style={styles.controlsRow}>
        <View style={styles.controlCell}>
          <Button
            label="Điều khiển thử nghiệm nội bộ"
            onPress={p.onToggleDemoControls}
            variant="secondary"
            style={landscape ? styles.landscapeControlBtn : undefined}
          />
        </View>
        <View style={styles.stopCell}>
          <Button
            label="Dừng phiên"
            onPress={p.onStop}
            variant="secondary"
            style={landscape ? styles.landscapeControlBtn : undefined}
          />
        </View>
      </View>

      {/* Collapsible Test Diagnostic Panel */}
      {p.demoControlsOpen && <CommonDemoControls state={state} p={p} />}
    </View>
  );
}

/** Error timeline bar with markers matching Figma UI-11 (Node 40:2) */
function ErrorTimelineBar({
  timeline,
  totalDurationMs,
}: {
  timeline: readonly TimelineEntry[];
  totalDurationMs: number;
}) {
  const fatalEntry = timeline.find(
    e => e.type === 'error_started' && e.ruleId?.includes('fatal')
  );
  const warningEntry = timeline.find(
    e => e.type === 'error_started' && e.ruleId?.includes('warning')
  );

  const durationSafe = Math.max(totalDurationMs, 1000);
  const fatalLeft = fatalEntry ? `${Math.min(90, Math.max(5, (fatalEntry.elapsedMs / durationSafe) * 100))}%` : undefined;
  const warningLeft = warningEntry ? `${Math.min(90, Math.max(15, (warningEntry.elapsedMs / durationSafe) * 100))}%` : undefined;

  return (
    <View style={styles.resultCard}>
      <Text style={styles.cardSectionTitle}>Dòng thời gian</Text>
      <View style={styles.timelineBarTrack}>
        {fatalEntry && <View style={[styles.timelineFatalMarker, { left: fatalLeft as any }]} />}
        {warningEntry && <View style={[styles.timelineWarnMarker, { left: warningLeft as any }]} />}
      </View>
      <View style={styles.timelineScaleRow}>
        <Text style={styles.timelineScaleText}>0:00</Text>
        <Text style={styles.timelineScaleText}>{duration(totalDurationMs)}</Text>
      </View>
      <View style={styles.timelineLegendCol}>
        {fatalEntry && (
          <Text style={styles.legendFatalText}>
            ✗ {duration(fatalEntry.elapsedMs)} Lỗi nghiêm trọng mô phỏng ({fatalEntry.ruleId})
          </Text>
        )}
        {warningEntry && (
          <Text style={styles.legendWarnText}>
            ▲ {duration(warningEntry.elapsedMs)} Cảnh báo mô phỏng ({warningEntry.ruleId})
          </Text>
        )}
        {!fatalEntry && !warningEntry && (
          <Text style={styles.mutedText}>Không có sự kiện lỗi mô phỏng trong phiên.</Text>
        )}
      </View>
    </View>
  );
}

/** 8 criteria breakdown table matching Figma UI-11 & UI-11b */
function ResultCriteriaTable() {
  const criteria = [
    { label: 'Kiểm tra phản ứng', status: 'Chưa đánh giá' },
    { label: 'Gọi 115', status: 'Chưa đánh giá' },
    { label: 'Ngửa đầu nâng cằm', status: 'Chưa đánh giá' },
    { label: '5 hơi thổi đầu', status: 'Chưa đo' },
    { label: 'Chu kỳ 30 : 2', status: 'Chưa đo' },
    { label: 'Nhịp ép trung bình', status: 'Chưa đo' },
    { label: 'Thời gian trong dải 100–120', status: 'Chưa đo' },
    { label: 'Độ sâu ép', status: 'Chưa đo' },
  ];
  return (
    <View style={styles.resultCard}>
      {criteria.map((item, index) => (
        <View key={item.label} style={[styles.criteriaRow, index === criteria.length - 1 && styles.noBorderBottom]}>
          <Text style={styles.criteriaLabel}>{item.label}</Text>
          <View style={styles.chipSoon}>
            <Text style={styles.chipSoonText}>{item.status}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function ResultScreen({
  result,
  seizureDemo,
  onRetry,
  onHome,
  onExport,
  onHistory,
}: ResultScreenProps) {
  const isSeizure = seizureDemo || result.moduleId.startsWith('seizure');
  const hasFatal = result.fatalEverOccurred;
  const isCompleted = result.completion === 'completed';
  const fatalEntry = result.timeline.find(
    e => e.type === 'error_started' && e.ruleId?.includes('fatal')
  );

  return (
    <ScrollView style={styles.light} contentContainerStyle={styles.resultPageContent}>
      {/* Subheader breadcrumb */}
      <Text style={styles.resultBreadcrumb}>
        {isSeizure
          ? `Co giật · bản demo · ${duration(result.elapsedMs)}`
          : `Đuối nước · ${duration(result.elapsedMs)}`}
      </Text>

      {/* Outcome Card */}
      {isSeizure ? (
        <View style={[styles.resultCard, hasFatal ? styles.outcomeCardFatal : styles.outcomeCardSuccess]}>
          <View style={hasFatal ? styles.chipBad : (isCompleted ? styles.chipOk : styles.chipWarn)}>
            <Text style={hasFatal ? styles.chipBadText : (isCompleted ? styles.chipOkText : styles.chipWarnText)}>
              {hasFatal ? 'CÓ LỖI MÔ PHỎNG' : (isCompleted ? 'HOÀN TẤT' : 'ĐÃ DỪNG')}
            </Text>
          </View>
          <Text style={styles.outcomeHeading}>
            Co giật · Kết quả demo giới hạn: một lỗi mô phỏng
          </Text>
          <Text style={styles.outcomeTitle}>
            {hasFatal
              ? `Đưa thìa vào miệng (${duration(fatalEntry?.elapsedMs ?? result.elapsedMs)})`
              : (isCompleted ? 'Hoàn tất kịch bản mô phỏng' : 'Phiên mô phỏng đã dừng')}
          </Text>
          <Text style={styles.outcomeMuted}>
            {hasFatal
              ? 'Ghi nhận thao tác đưa vật vào miệng trong kịch bản mô phỏng.'
              : 'Chưa có lỗi mô phỏng nào được ghi nhận.'}
          </Text>
          {hasFatal && (
            <Text style={styles.fatalText}>
              ■ Đã có lỗi nghiêm trọng trong phiên · Lịch sử được giữ lại
            </Text>
          )}
        </View>
      ) : hasFatal ? (
        <View style={[styles.resultCard, styles.outcomeCardFatal]}>
          <View style={styles.chipBad}>
            <Text style={styles.chipBadText}>CÓ LỖI MÔ PHỎNG</Text>
          </View>
          <Text style={styles.outcomeTitle}>
            {fatalEntry
              ? `Có lỗi nguy hiểm mô phỏng (${duration(fatalEntry.elapsedMs)})`
              : 'Có lỗi nguy hiểm mô phỏng'}
          </Text>
          <Text style={styles.outcomeMuted}>
            Chưa đánh giá điểm kỹ thuật. Phiên đã ghi nhận lỗi nguy hiểm mô phỏng.
          </Text>
          <Text style={styles.fatalText}>
            ■ Đã có lỗi nghiêm trọng trong phiên · Lịch sử được giữ lại
          </Text>
        </View>
      ) : (
        <View style={[styles.resultCard, styles.outcomeCardSuccess]}>
          <View style={styles.rowLayout}>
            {isCompleted && (
              <View style={styles.successIconCircle}>
                <Text style={styles.successIconCheck}>✓</Text>
              </View>
            )}
            <View style={isCompleted ? styles.chipOk : styles.chipWarn}>
              <Text style={isCompleted ? styles.chipOkText : styles.chipWarnText}>
                {isCompleted ? 'HOÀN TẤT' : 'ĐÃ DỪNG'}
              </Text>
            </View>
          </View>
          <Text style={styles.outcomeTitle}>
            {isCompleted ? 'Không có lỗi nguy hiểm mô phỏng' : 'Phiên mô phỏng đã dừng'}
          </Text>
          <Text style={styles.outcomeMuted}>
            Chưa đánh giá kỹ năng sơ cứu. Kịch bản mô phỏng kỹ thuật.
          </Text>
        </View>
      )}

      {/* Error Timeline (for drowning sessions) */}
      {!isSeizure && (
        <ErrorTimelineBar timeline={result.timeline} totalDurationMs={result.elapsedMs} />
      )}

      {/* 8 Criteria Table */}
      {!isSeizure && <ResultCriteriaTable />}

      {/* Advice Card */}
      <View style={[styles.resultCard, styles.adviceCard]}>
        {isSeizure ? (
          <>
            <Text style={styles.cardSectionTitle}>Làm đúng khi có người co giật</Text>
            <Text style={styles.adviceItem}>• Không nhét gì vào miệng, không đè giữ tay chân.</Text>
            <Text style={styles.adviceItem}>• Dẹp vật cứng xung quanh, kê đầu bằng vật mềm.</Text>
            <Text style={styles.adviceItem}>• Bấm giờ cơn giật. Trường hợp khẩn cấp: gọi 115 ngay.</Text>
            <Text style={styles.adviceItem}>• Hết cơn: đặt nằm nghiêng.</Text>
          </>
        ) : hasFatal ? (
          <Text style={styles.adviceText}>
            <Text style={styles.boldText}>Lời khuyên: </Text>
            Giữ bé nằm yên trên sàn. Không nhấc bé lên trước khi thổi ngạt và ép tim.
          </Text>
        ) : (
          <Text style={styles.adviceText}>
            <Text style={styles.boldText}>Lời khuyên: </Text>
            Tiếp tục luyện tập ép tim và thổi ngạt đúng kỹ thuật theo hướng dẫn.
          </Text>
        )}
      </View>

      {/* Test & Clinical Disclosures */}
      <Text style={styles.label}>MÔ PHỎNG · Chưa có nhận diện AI · BẢN NHÁP</Text>
      <Text style={styles.title}>
        {result.completion === 'completed' ? 'Hoàn tất mô phỏng' : 'Phiên đã dừng'}
      </Text>
      <Text style={styles.text}>Chưa đánh giá · Không chứng nhận kỹ năng sơ cứu.</Text>
      <Text style={styles.text}>
        Thời gian phiên: {duration(result.elapsedMs)} · Thời gian luyện tập:{' '}
        {duration(result.activeTrainingMs)}
      </Text>

      {/* Generic metrics for backward test compatibility */}
      <Metrics />
      <Text style={styles.text}>Điểm: Chưa đánh giá</Text>
      <Text style={styles.mutedText}>
        Cấu hình: {result.moduleId} · {result.configVersion} · schema {result.configSchemaVersion} ·
        bản nháp
      </Text>
      <Text style={styles.mutedText}>
        Nguồn sự kiện: {result.provenance.length ? result.provenance.join(', ') : 'Chưa có'}
      </Text>

      <SafetyNotice />

      <Timeline entries={result.timeline} />

      {/* Reachable Action Buttons */}
      <View style={styles.resultActionsCol}>
        <Button label="Thử lại" onPress={onRetry} />
        <Button label="Trang chủ" onPress={onHome} variant="secondary" />
        <Button label="Xuất kết quả" onPress={onExport} variant="secondary" />
        <Button label="Lịch sử" onPress={onHistory} variant="secondary" />
      </View>
    </ScrollView>
  );
}

export function HistoryScreen({ results, error, onSelect, onHome }: HistoryScreenProps) {
  return (
    <ScrollView style={styles.light} contentContainerStyle={styles.resultPageContent}>
      <Text style={styles.label}>MÔ PHỎNG · Chưa có nhận diện AI · BẢN NHÁP</Text>
      <Text style={styles.title}>Lịch sử mô phỏng</Text>

      {error ? <Text style={styles.fatalText}>{error}</Text> : null}

      {results.length === 0 ? (
        <Text style={styles.text}>Chưa có phiên mô phỏng</Text>
      ) : (
        results.map(result => (
          <View key={result.sessionId} style={styles.historyCard}>
            <View style={styles.historyCardHeader}>
              <Text style={styles.historyDateText}>
                {result.startedAt} ·{' '}
                {result.moduleId.startsWith('seizure') ? 'Co giật' : 'Đuối nước'}
              </Text>
              <View
                style={
                  result.fatalEverOccurred
                    ? styles.chipBad
                    : result.completion === 'completed'
                    ? styles.chipOk
                    : styles.chipWarn
                }
              >
                <Text
                  style={
                    result.fatalEverOccurred
                      ? styles.chipBadText
                      : result.completion === 'completed'
                      ? styles.chipOkText
                      : styles.chipWarnText
                  }
                >
                  {result.fatalEverOccurred
                    ? 'LỖI NGUY HIỂM'
                    : result.completion === 'completed'
                    ? 'HOÀN TẤT'
                    : 'ĐÃ DỪNG'}
                </Text>
              </View>
            </View>
            <Text style={styles.mutedText}>
              {result.completion === 'completed' ? 'Hoàn tất mô phỏng' : 'Phiên đã dừng'} · Thời
              lượng: {duration(result.elapsedMs)} · Chưa đánh giá
            </Text>
            <Button
              label="Xem kết quả"
              onPress={() => onSelect(result)}
              variant="secondary"
              style={styles.historySelectButton}
            />
          </View>
        ))
      )}

      <Button label="Trang chủ" onPress={onHome} variant="secondary" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fullscreenFill: {
    flex: 1,
    backgroundColor: colors.training,
  },
  recoveredScreen: {
    backgroundColor: '#15803D',
  },
  fatalScreen: {
    backgroundColor: '#DC2626',
  },
  trackingScreen: {
    backgroundColor: '#B45309',
  },
  warningBorderContainer: {
    borderWidth: 10,
    borderColor: '#F59E0B',
  },

  // Top Bar (Figma v2 single-row 48px, high contrast light-on-dark, readable at 2m)
  hudTopBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(11, 18, 32, 0.75)',
  },
  hudTopBarCompact: {
    height: 42,
    paddingHorizontal: 16,
  },
  fatalTopBar: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  trackingTopBar: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  hudTopBarText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
  },
  hudStepName: {
    color: colors.white,
    fontWeight: '700',
  },
  hudTopBarMuted: {
    color: '#F1F5F9',
    fontSize: 16,
    fontWeight: '700',
  },

  // Notice Container
  noticeContainer: {
    paddingHorizontal: 20,
    paddingTop: 2,
    gap: 3,
  },

  // Main Layout
  contentScrollView: {
    flex: 1,
    width: '100%',
  },
  contentScrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingVertical: 2,
  },
  trainingBody: {
    paddingHorizontal: 20,
    paddingVertical: 4,
    gap: spacing.sm,
  },
  rowLayout: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colLayout: {
    flexDirection: 'column',
  },
  promptArea: {
    flex: 2,
    gap: 4,
    justifyContent: 'center',
  },
  hudPanelContainer: {
    flex: 1,
    maxWidth: 290,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Prompt Typography (~2m training hierarchy)
  heroPrompt: {
    color: colors.white,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
  },
  heroPromptCompact: {
    fontSize: 28,
    lineHeight: 34,
  },
  promptSub: {
    color: '#CBD5E1',
    fontSize: 16,
    lineHeight: 22,
  },
  promptSubCompact: {
    fontSize: 14,
    lineHeight: 18,
  },
  warningHeroPrompt: {
    color: '#FCD34D',
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
  },
  warningPromptSub: {
    color: '#CBD5E1',
    fontSize: 16,
    lineHeight: 22,
  },
  successStateTag: {
    color: '#86EFAC',
    fontSize: 18,
    fontWeight: '800',
  },
  cycleStateTag: {
    color: '#38BDF8',
    fontSize: 18,
    fontWeight: '800',
  },
  warningStateTag: {
    color: '#FCD34D',
    fontSize: 18,
    fontWeight: '800',
  },
  progressSummary: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  progressSummaryCompact: {
    fontSize: 13,
    lineHeight: 16,
  },
  recoveryWarningNotice: {
    color: '#FCD34D',
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 2,
  },

  // Hero words for fatal / recovery / tracking overlays
  heroText: {
    color: colors.white,
    fontSize: 60,
    lineHeight: 68,
    fontWeight: '900',
  },
  heroTextCompact: {
    fontSize: 38,
    lineHeight: 44,
  },
  heroSubtitle: {
    color: colors.white,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '800',
  },
  heroSubtitleCompact: {
    fontSize: 20,
    lineHeight: 26,
  },
  heroExplanation: {
    color: colors.white,
    fontSize: 20,
    lineHeight: 28,
  },
  heroExplanationCompact: {
    fontSize: 15,
    lineHeight: 20,
  },
  trackingBody: {
    flex: 1,
    paddingHorizontal: 40,
    justifyContent: 'center',
    gap: 12,
  },
  heroTextTracking: {
    color: colors.white,
    fontSize: 52,
    lineHeight: 60,
    fontWeight: '900',
  },
  heroTextTrackingCompact: {
    fontSize: 34,
    lineHeight: 40,
  },
  heroSubtitleTracking: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
  },
  heroSubtitleTrackingCompact: {
    fontSize: 18,
    lineHeight: 24,
  },
  heroExplanationTracking: {
    color: colors.white,
    fontSize: 20,
    lineHeight: 28,
  },
  heroExplanationTrackingCompact: {
    fontSize: 15,
    lineHeight: 20,
  },
  sideGraphicArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giantCircleBadge: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  giantCircleBadgeCompact: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  giantCircleExclamation: {
    color: colors.white,
    fontSize: 90,
    fontWeight: '900',
  },
  giantCircleExclamationCompact: {
    fontSize: 56,
  },
  giantCircleCheck: {
    color: colors.white,
    fontSize: 96,
    fontWeight: '900',
  },
  giantCircleCheckCompact: {
    fontSize: 60,
  },

  // Graphic Panels for Steps 1–4
  graphicBox: {
    width: 260,
    backgroundColor: 'rgba(11, 18, 32, 0.85)',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dollFigureContainer: {
    width: 120,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dollHead: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FCD34D',
  },
  dollTorso: {
    width: 44,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#FDE68A',
    marginTop: 4,
  },
  tapHandLeft: {
    position: 'absolute',
    top: 40,
    left: 10,
    width: 32,
    height: 6,
    backgroundColor: '#22D3EE',
    borderRadius: 3,
    transform: [{ rotate: '40deg' }],
  },
  tapHandRight: {
    position: 'absolute',
    top: 40,
    right: 10,
    width: 32,
    height: 6,
    backgroundColor: '#22D3EE',
    borderRadius: 3,
    transform: [{ rotate: '-40deg' }],
  },
  graphicCaption: {
    color: '#CBD5E1',
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  countdownRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 8,
    borderColor: '#0F9D8A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownRingNumber: {
    color: colors.white,
    fontSize: 54,
    fontWeight: '800',
  },
  airwayDiagram: {
    width: 140,
    height: 90,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  airwayBody: {
    position: 'absolute',
    bottom: 10,
    left: 20,
    width: 110,
    height: 32,
    borderRadius: 14,
    backgroundColor: '#FDE68A',
  },
  airwayHead: {
    position: 'absolute',
    bottom: 24,
    left: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FCD34D',
  },
  airwayForeheadHand: {
    position: 'absolute',
    top: 14,
    left: 16,
    width: 24,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22D3EE',
    transform: [{ rotate: '-35deg' }],
  },
  airwayChinHand: {
    position: 'absolute',
    bottom: 18,
    left: 42,
    width: 20,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22D3EE',
    transform: [{ rotate: '45deg' }],
  },
  inlineCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dotWaiting: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotWaitingText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '800',
  },
  panelSmallLabel: {
    fontSize: 13,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  panelBigCount: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '800',
    color: colors.white,
  },
  panelCountTotal: {
    fontSize: 22,
    color: '#94A3B8',
  },
  breathDotsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  breathDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  breathDotDone: {
    backgroundColor: '#22C55E',
  },
  breathDotPending: {
    backgroundColor: '#334155',
  },

  // CPR Tachometer
  tachometerContainer: {
    width: 260,
    backgroundColor: 'rgba(11, 18, 32, 0.85)',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  panelDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    marginVertical: 4,
  },
  bpmHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  bpmStatusTag: {
    fontSize: 14,
    fontWeight: '800',
  },
  bpmValue: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
  },
  gaugeTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#334155',
    position: 'relative',
    marginTop: 4,
  },
  gaugeZone: {
    position: 'absolute',
    left: '33.33%',
    width: '33.34%',
    top: 0,
    bottom: 0,
    backgroundColor: '#22C55E',
    borderRadius: 5,
  },
  gaugeNeedle: {
    position: 'absolute',
    top: -4,
    width: 3,
    height: 18,
    backgroundColor: colors.white,
    borderRadius: 2,
    marginLeft: -1.5,
  },
  gaugeScale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  gaugeScaleText: {
    color: '#94A3B8',
    fontSize: 11,
  },

  // Bottom Critical Controls
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 6,
  },
  controlCell: {
    flex: 2,
  },
  stopCell: {
    flex: 1,
  },
  landscapeControlBtn: {
    minHeight: 44,
    height: 44,
    minWidth: 44,
    paddingVertical: 0,
    paddingHorizontal: spacing.md,
  },

  // Footers
  footerBarDark: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  footerBarDarkCompact: {
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  fatalFooterBar: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  footerLightGreen: {
    color: '#DCFCE7',
    fontSize: 13,
  },
  footerLightRed: {
    color: '#FECACA',
    fontSize: 13,
  },

  // Notice Badge
  noticeBadge: {
    borderLeftWidth: 4,
    borderRadius: radii.small,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    marginVertical: 2,
  },
  noticeBadgeText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },

  // Drawer
  demoDrawer: {
    maxHeight: 180,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderTopWidth: 1,
    borderTopColor: colors.darkBorder,
    padding: spacing.md,
  },
  demoDrawerContent: {
    gap: spacing.xs,
  },

  // Result & History Screens (Portrait)
  light: {
    flex: 1,
    backgroundColor: colors.menu,
  },
  resultPageContent: {
    padding: spacing.lg,
    gap: spacing.md,
    flexGrow: 1,
  },
  resultBreadcrumb: {
    color: colors.muted,
    fontSize: 14,
  },
  resultCard: {
    backgroundColor: colors.white,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
    gap: 8,
  },
  outcomeCardFatal: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  outcomeCardSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  outcomeHeading: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  outcomeTitle: {
    color: colors.ink,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
  },
  outcomeMuted: {
    color: '#334155',
    fontSize: 14,
    lineHeight: 20,
  },
  cardSectionTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  timelineBarTrack: {
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    position: 'relative',
    overflow: 'hidden',
    marginVertical: 6,
  },
  timelineFatalMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '6%',
    backgroundColor: '#EF4444',
    borderRadius: 4,
  },
  timelineWarnMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '8%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  timelineScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timelineScaleText: {
    color: colors.muted,
    fontSize: 12,
  },
  timelineLegendCol: {
    gap: 4,
    marginTop: 6,
  },
  legendFatalText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
  },
  legendWarnText: {
    color: '#B45309',
    fontSize: 13,
    fontWeight: '600',
  },

  // 8 Criteria Rows
  criteriaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  noBorderBottom: {
    borderBottomWidth: 0,
  },
  criteriaLabel: {
    color: colors.ink,
    fontSize: 14,
  },
  criteriaBoldValue: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '800',
  },

  // Advice Card
  adviceCard: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
  },
  adviceItem: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 22,
  },
  adviceText: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
  },
  boldText: {
    fontWeight: '700',
  },

  // Chips
  chipOk: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  chipOkText: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: '700',
  },
  chipBad: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  chipBadText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '700',
  },
  chipWarn: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  chipWarnText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '700',
  },
  chipSoon: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  chipSoonText: {
    color: colors.soonText,
    fontSize: 12,
    fontWeight: '700',
  },
  successIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.positive,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  successIconCheck: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
  },

  resultActionsCol: {
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },

  // History Screen
  historyCard: {
    backgroundColor: colors.white,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    gap: spacing.xs,
  },
  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyDateText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  historySelectButton: {
    marginTop: 4,
  },

  // General text styles
  label: {
    color: colors.brand,
    fontWeight: '800',
  },
  title: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: '900',
  },
  heading: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '800',
  },
  text: {
    color: colors.ink,
    fontSize: 15,
  },
  mutedText: {
    color: colors.muted,
    fontSize: 13,
  },
  fatalText: {
    color: '#A51D1D',
    fontWeight: '800',
    fontSize: 15,
  },
  darkHeading: {
    color: colors.onDark,
    fontSize: 18,
    fontWeight: '800',
  },
  darkCaptionText: {
    color: colors.onDark,
    fontSize: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCell: {
    minWidth: 85,
  },
  darkMetricVal: {
    color: colors.onDark,
    fontSize: 18,
    fontWeight: '800',
  },
  lightMetricVal: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '800',
  },
  group: {
    gap: spacing.xs,
  },
});
