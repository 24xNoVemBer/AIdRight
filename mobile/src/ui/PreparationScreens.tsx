import React, { type ReactNode } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, SafetyNotice, textStyles } from './Primitives';
import { colors, dimensions, radii, spacing, typography } from './tokens';

export type PreparationScreenId =
  | 'UI-01'
  | 'UI-02'
  | 'UI-02b'
  | 'UI-03'
  | 'UI-04'
  | 'UI-04b'
  | 'UI-04c'
  | 'UI-05'
  | 'UI-05b'
  | 'UI-06'
  | 'UI-10a'
  | 'future';

export type CheckKey = 'shoulders' | 'doll' | 'light';

export type PreparationScreenProps = {
  screen: PreparationScreenId;
  message?: string;
  speakerStatus?: string;
  countdown?: 3 | 2 | 1 | null;
  isLandscape?: boolean;
  preparing?: boolean;
  checks?: Partial<Record<CheckKey, boolean>>;
  preview?: ReactNode;
  canAskAgain?: boolean;
  onStart?: () => void;
  onRequestCamera?: () => void;
  onRetryCamera?: () => void;
  onOpenSettings?: () => void;
  onCameraFreeDemo?: () => void;
  onChooseScenario?: (scenario: 'drowning' | 'seizure') => void;
  onContinue?: () => void;
  onBack?: () => void;
  onSpeakerTest?: () => void;
  onToggleCheck?: (key: CheckKey) => void;
  onOpenHistory?: () => void;
  onOpenFuture?: () => void;
  scenario?: 'drowning' | 'seizure';
};

const checksList: { key: CheckKey; label: string }[] = [
  { key: 'shoulders', label: 'Thấy vai và nửa người trên' },
  { key: 'doll', label: 'Búp bê trong khung xanh' },
  { key: 'light', label: 'Đủ sáng' },
];

/** Top-down visual diagram of tripod setup (Figma Node 20:2 / v2). */
function TopDownSetupDiagram() {
  return (
    <View style={styles.diagramContainer} accessibilityLabel="Sơ đồ nhìn từ trên xuống: Đặt búp bê và điện thoại">
      <Text style={styles.diagramTopLeftLabel}>Nhìn từ trên xuống</Text>

      {/* Doll (Búp bê) lying on floor */}
      <View style={styles.diagramDollWrapper}>
        <View style={styles.diagramDollHead} />
        <View style={styles.diagramDollBody} />
        <Text style={styles.diagramDollLabel}>Búp bê</Text>
      </View>

      {/* User kneeling at doll's chest (Bạn quỳ ở đây) */}
      <View style={styles.diagramUserWrapper}>
        <View style={styles.diagramUserBody}>
          <View style={styles.diagramUserHead} />
        </View>
        <Text style={styles.diagramUserLabel}>Bạn quỳ ở đây</Text>
      </View>

      {/* Phone on tripod at 45 degree angle */}
      <View style={styles.diagramTripodWrapper}>
        <View style={styles.diagramPhone} />
        <Text style={styles.diagramAngleBadge}>45°</Text>
        <Text style={styles.diagramDistanceLabel}>khoảng 2 m</Text>
      </View>

      {/* Bottom caption */}
      <Text style={styles.diagramBottomCaption}>Điện thoại nằm ngang, cao ngang thắt lưng</Text>
    </View>
  );
}

/** Rotation illustration for portrait-to-landscape (Figma Node 21:2 / v2). */
function PhoneRotationGraphic() {
  return (
    <View style={styles.rotationGraphicBox} accessibilityLabel="Minh họa xoay ngang điện thoại">
      {/* Portrait phone outline */}
      <View style={styles.rotationPhoneVertical} />
      {/* Curved rotation arrow */}
      <Text style={styles.rotationArrowText}>↻</Text>
      {/* Landscape phone outline */}
      <View style={styles.rotationPhoneHorizontal} />
    </View>
  );
}

/** Visual stick figure and target doll frame for calibration overlay (Figma Nodes 23:2 & 24:2). */
function StickFigureGuide({ isLocked }: { isLocked: boolean }) {
  return (
    <View
      style={styles.stickFigureContainer}
      accessibilityLabel={
        isLocked
          ? 'Minh họa tư thế đã nhận diện vai và búp bê trong khung xanh'
          : 'Minh họa tư thế chưa nhận diện đủ vai'
      }
    >
      {/* Kneeling cyan stick figure */}
      <View style={styles.figureWrapper}>
        {/* Head */}
        {isLocked ? (
          <View style={styles.figureHeadLocked} />
        ) : (
          <View style={styles.figureHeadClipped} />
        )}
        {/* Torso */}
        <View style={isLocked ? styles.figureTorsoLocked : styles.figureTorsoClipped} />
        {/* Shoulder dots in locked state */}
        {isLocked ? (
          <>
            <View style={styles.figureShoulderDotLeft} />
            <View style={styles.figureShoulderDotRight} />
          </>
        ) : null}
        {/* Arms reaching to doll */}
        <View style={styles.figureArmLeft} />
        <View style={styles.figureArmRight} />
        {/* Legs kneeling */}
        <View style={styles.figureLegBack} />
        <View style={styles.figureLegKnee} />
      </View>

      {/* Target frame with doll pill */}
      <View
        style={[
          styles.targetBox,
          isLocked ? styles.targetBoxLocked : styles.targetBoxDashed,
        ]}
      >
        <View style={styles.dollPill} />
        <Text style={styles.srOnly}>
          {isLocked ? '✓ Búp bê đã ở trong khung' : 'Đặt búp bê vào khung xanh'}
        </Text>
      </View>
    </View>
  );
}

export function PreparationScreen(props: PreparationScreenProps) {
  const { screen, checks = {}, message, preview, scenario = 'drowning' } = props;
  const isLandscapeRegion = screen === 'UI-04c' || screen === 'UI-05' || screen === 'UI-05b' || screen === 'UI-06';
  const isDarkCanvas = screen === 'UI-04b' || isLandscapeRegion;
  const ready = checksList.every(item => checks[item.key] === true);

  let content: ReactNode;
  switch (screen) {
    case 'UI-01':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            {/* Logo box */}
            <View style={styles.logoBox}>
              <Image
                source={require('../../assets/design/logo-heart.png')}
                style={styles.logoImage}
                resizeMode="contain"
                accessibilityLabel="First AIde Logo"
              />
            </View>

            {/* Heading 1 */}
            <Text style={styles.screenHeadingH1}>First AIde</Text>

            {/* Subtitle */}
            <Text style={styles.screenSubtitleLg}>
              Tập sơ cứu với búp bê theo hướng dẫn mô phỏng. Camera hỗ trợ xem trước tại chỗ, chưa có nhận diện AI.
            </Text>

            {/* Three-step introduction card */}
            <View style={styles.threeStepCard}>
              <View style={styles.stepItem}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>1</Text>
                </View>
                <Text style={styles.stepLabel}>Đặt điện thoại trên chân máy</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>2</Text>
                </View>
                <Text style={styles.stepLabel}>Tập trên búp bê, nghe lời nhắc</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>3</Text>
                </View>
                <Text style={styles.stepLabel}>Xem lỗi và tập lại cho đúng</Text>
              </View>
            </View>

            {/* Safety callout */}
            <SafetyNotice />
          </View>

          {/* Action area */}
          <View style={styles.actionBlock}>
            <Button label="Tôi đã hiểu, Bắt đầu" onPress={props.onStart}>
              <Text style={styles.primaryButtonText}>
                Tôi đã hiểu, <Text style={styles.primaryButtonBold}>Bắt đầu</Text>
              </Text>
            </Button>
            <View style={styles.secondaryRow}>
              <Button
                label="Lịch sử"
                variant="quiet"
                onPress={props.onOpenHistory}
                style={styles.quietAccessBtn}
                textStyle={styles.quietAccessText}
              />
              <Button
                label="Lớp học · Sắp có"
                variant="quiet"
                disabled
                style={styles.quietAccessBtn}
                textStyle={styles.disabledAccessText}
              />
            </View>
          </View>
        </View>
      );
      break;

    case 'UI-02':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            {/* Camera icon box */}
            <View style={styles.iconBoxCamera}>
              <Image
                source={require('../../assets/design/icon-camera.png')}
                style={styles.iconCamera}
                resizeMode="contain"
                accessibilityLabel="Biểu tượng camera"
              />
            </View>

            {/* Heading 1 */}
            <Text style={styles.screenHeadingH2}>Cho phép dùng camera</Text>

            {/* Subtitle */}
            <Text style={styles.screenSubtitle}>
              Camera dùng để xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ. App không dùng micro.
            </Text>

            {/* Privacy Card */}
            <View style={styles.cardContainer}>
              <View style={styles.privacyItem}>
                <View style={styles.checkPill}>
                  <Text style={styles.checkPillText}>✓</Text>
                </View>
                <Text style={styles.privacyDescription}>
                  Camera chỉ dùng hiển thị xem trước, <Text style={styles.boldText}>không ghi hình hay tải lên</Text>.
                </Text>
              </View>
              <View style={styles.privacyItem}>
                <View style={styles.checkPill}>
                  <Text style={styles.checkPillText}>✓</Text>
                </View>
                <Text style={styles.privacyDescription}>
                  Bản mô phỏng hiện <Text style={styles.boldText}>chưa có nhận diện AI</Text>, không lưu điểm số hay tư thế.
                </Text>
              </View>
              <View style={styles.privacyItem}>
                <View style={styles.checkPill}>
                  <Text style={styles.checkPillText}>✓</Text>
                </View>
                <Text style={styles.privacyDescription}>
                  Bạn có thể tắt quyền bất cứ lúc nào trong cài đặt thiết bị.
                </Text>
              </View>
            </View>
          </View>

          {/* Action area */}
          <View style={styles.actionBlock}>
            <Button label="Cho phép camera" onPress={props.onRequestCamera} />
            <Button
              label="Demo không cần camera"
              variant="secondary"
              onPress={props.onCameraFreeDemo}
              style={styles.secondaryBtn}
            />
          </View>
        </View>
      );
      break;

    case 'UI-02b':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            {/* Warning icon box */}
            <View style={styles.iconBoxWarning}>
              <Image
                source={require('../../assets/design/icon-warning.png')}
                style={styles.iconWarning}
                resizeMode="contain"
                accessibilityLabel="Chưa có quyền camera"
              />
            </View>

            {/* Heading 1 */}
            <Text style={styles.screenHeadingH2}>Chưa có quyền camera</Text>

            {/* Subtitle */}
            <Text style={styles.screenSubtitle}>
              {Platform.OS === 'web'
                ? 'Camera dùng để xem trước khung ngắm tại chỗ. Bật lại quyền theo hướng dẫn dưới đây hoặc chọn Demo không cần camera.'
                : 'Camera chỉ dùng để xem trước khung ngắm và hỗ trợ căn chỉnh tại chỗ; chưa có nhận diện AI và không tải video lên mạng.'}
            </Text>

            {message ? (
              <View style={styles.noticeCallout}>
                <Text style={styles.noticeCalloutText}>{message}</Text>
              </View>
            ) : null}

            {props.canAskAgain === false && Platform.OS !== 'web' ? (
              <View style={styles.noticeCallout}>
                <Text style={styles.noticeCalloutText}>
                  Hệ thống đã ghi nhớ từ chối quyền. Hãy mở Cài đặt để bật lại camera cho Expo Go (hoặc First AIde), sau đó quay lại ứng dụng và bấm Thử lại.
                </Text>
              </View>
            ) : null}

            {Platform.OS === 'web' ? (
              <>
                {/* Android / Desktop Chrome */}
                <View style={styles.guideCard}>
                  <Text style={styles.guideHeading}>Android / Máy tính (Chrome)</Text>
                  <Text style={styles.guideBody}>
                    Chạm biểu tượng cài đặt bên trái thanh địa chỉ → Quyền trang web → Camera → Cho phép.
                  </Text>
                </View>

                {/* iPhone / Safari */}
                <View style={styles.guideCard}>
                  <Text style={styles.guideHeading}>iPhone (Safari / Trình duyệt)</Text>
                  <Text style={styles.guideBody}>
                    {`Chạm "aA" trên thanh địa chỉ → Cài đặt trang web → Camera → Cho phép.`}
                  </Text>
                </View>
              </>
            ) : (
              <>
                {/* iOS native / Expo Go */}
                <View style={styles.guideCard}>
                  <Text style={styles.guideHeading}>iPhone (Cài đặt iOS)</Text>
                  <Text style={styles.guideBody}>
                    Vào Cài đặt máy → Expo Go (hoặc First AIde) → Bật Camera.
                  </Text>
                </View>

                {/* Android native / Expo Go */}
                <View style={styles.guideCard}>
                  <Text style={styles.guideHeading}>Android (Cài đặt ứng dụng)</Text>
                  <Text style={styles.guideBody}>
                    Vào Cài đặt máy → Ứng dụng → Expo Go (hoặc First AIde) → Quyền → Camera → Cho phép.
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Action area */}
          <View style={styles.actionBlock}>
            {Platform.OS !== 'web' && props.onOpenSettings ? (
              props.canAskAgain === false ? (
                <>
                  <Button label="Mở Cài đặt" onPress={props.onOpenSettings} />
                  <Button
                    label="Thử lại"
                    variant="secondary"
                    onPress={props.onRetryCamera}
                    style={styles.secondaryBtn}
                  />
                  <Button
                    label="Demo không cần camera"
                    variant="secondary"
                    onPress={props.onCameraFreeDemo}
                    style={styles.secondaryBtn}
                  />
                </>
              ) : (
                <>
                  <Button label="Thử lại" onPress={props.onRetryCamera} />
                  <Button
                    label="Mở Cài đặt"
                    variant="secondary"
                    onPress={props.onOpenSettings}
                    style={styles.secondaryBtn}
                  />
                  <Button
                    label="Demo không cần camera"
                    variant="secondary"
                    onPress={props.onCameraFreeDemo}
                    style={styles.secondaryBtn}
                  />
                </>
              )
            ) : (
              <>
                <Button label="Thử lại" onPress={props.onRetryCamera} />
                <Button
                  label="Demo không cần camera"
                  variant="secondary"
                  onPress={props.onCameraFreeDemo}
                  style={styles.secondaryBtn}
                />
              </>
            )}
          </View>
        </View>
      );
      break;

    case 'UI-03':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            {/* Heading 1 */}
            <Text style={styles.screenHeadingH2}>Hôm nay tập tình huống nào?</Text>
            <Text style={styles.screenSubtitle}>Bạn muốn luyện tập gì?</Text>

            {/* Drowning scenario card (Primary active emerald card) */}
            <View style={styles.drowningCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.drowningCardTitle}>Đuối nước (trẻ em)</Text>
                <View style={styles.readyPill}>
                  <Text style={styles.readyPillText}>Sẵn sàng</Text>
                </View>
              </View>
              <Text style={styles.drowningCardDescription}>
                Quy trình mẫu: Kiểm tra phản ứng, gọi 115, ngửa đầu, 5 hơi thổi đầu, 5 chu kỳ 30 ép : 2 thổi. Mô phỏng kịch bản có lỗi nhấc búp bê.
              </Text>
              <View style={styles.drowningMetaRow}>
                <Text style={styles.drowningMetaText}>⏱ Demo kịch bản kỹ thuật (~32 giây) · Búp bê trẻ em</Text>
              </View>
              <Button
                label="Chọn đuối nước"
                variant="secondary"
                onPress={() => props.onChooseScenario?.('drowning')}
                style={styles.emeraldSelectBtn}
                textStyle={styles.emeraldSelectBtnText}
              />
            </View>

            {/* Seizure demo card (Secondary active card) */}
            <View style={styles.seizureCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.seizureCardTitle}>Co giật</Text>
                <View style={styles.demoPill}>
                  <Text style={styles.demoPillText}>Bản demo</Text>
                </View>
              </View>
              <Text style={styles.seizureCardDescription}>
                Bản demo minh họa lỗi đưa vật vào miệng. Cần một người đóng vai.
              </Text>
              <View style={styles.seizureMetaRow}>
                <Text style={styles.seizureMetaText}>⏱ Demo kịch bản kỹ thuật (~11 giây)</Text>
              </View>
              <Button
                label="Chọn demo co giật"
                variant="secondary"
                onPress={() => props.onChooseScenario?.('seizure')}
                style={styles.secondarySelectBtn}
              />
            </View>

            {/* Roadmap / Future cards */}
            <View style={styles.soonCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.soonCardTitle}>Hóc dị vật</Text>
                <View style={styles.soonPill}>
                  <Text style={styles.soonPillText}>Sắp có</Text>
                </View>
              </View>
            </View>

            <View style={styles.soonCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.soonCardTitle}>Chảy máu · Rắn cắn · Tai nạn</Text>
                <View style={styles.soonPill}>
                  <Text style={styles.soonPillText}>Sắp có</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Action area */}
          <View style={styles.actionBlock}>
            <Button
              label="Tình huống khác · Sắp có"
              disabled
              style={styles.disabledSoonBtn}
              textStyle={styles.disabledAccessText}
            />
            <Text style={styles.footerNoteText}>
              Công cụ luyện tập · Gặp nạn nhân thật gọi 115
            </Text>
            <View style={styles.secondaryRow}>
              <Button
                label="Lịch sử"
                variant="quiet"
                onPress={props.onOpenHistory}
                style={styles.quietAccessBtn}
                textStyle={styles.quietAccessText}
              />
            </View>
          </View>
        </View>
      );
      break;

    case 'UI-04':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            <Text style={styles.breadcrumbText}>Chuẩn bị</Text>
            <Text style={styles.screenHeadingH2}>Đặt búp bê và điện thoại</Text>

            {/* Top-down visual setup diagram */}
            <TopDownSetupDiagram />

            {/* 4 numbered setup steps */}
            <View style={styles.setupStepsCard}>
              <View style={styles.setupStepRow}>
                <View style={styles.setupNumberPill}><Text style={styles.setupNumberText}>1</Text></View>
                <Text style={styles.setupStepText}>Đặt búp bê nằm ngửa trên sàn</Text>
              </View>
              <View style={styles.setupStepRow}>
                <View style={styles.setupNumberPill}><Text style={styles.setupNumberText}>2</Text></View>
                <Text style={styles.setupStepText}>Quỳ cạnh ngực búp bê, phía gần máy</Text>
              </View>
              <View style={styles.setupStepRow}>
                <View style={styles.setupNumberPill}><Text style={styles.setupNumberText}>3</Text></View>
                <Text style={styles.setupStepText}>Chân máy chéo 45°, cách khoảng 3 bước chân (2 m)</Text>
              </View>
              <View style={styles.setupStepRow}>
                <View style={styles.setupNumberPill}><Text style={styles.setupNumberText}>4</Text></View>
                <Text style={styles.setupStepText}>Bật âm lượng to</Text>
              </View>
            </View>

            {/* Speaker test notice & trigger */}
            <View style={styles.speakerTestBox}>
              <Text style={styles.speakerNoticeText}>
                Chạm nút bên dưới, bạn sẽ nghe một tiếng bíp thử loa.
              </Text>
              <Button
                label="Thử loa"
                variant="secondary"
                onPress={props.onSpeakerTest}
                style={styles.speakerTestBtn}
              />
              {props.speakerStatus ? (
                <Text accessibilityLiveRegion="polite" style={styles.speakerStatusText}>
                  {props.speakerStatus}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Action area */}
          <View style={styles.actionBlock}>
            <Button label="Đã đặt xong · Tiếp tục" onPress={props.onContinue} />
          </View>
        </View>
      );
      break;

    case 'UI-04b':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.darkMainBlockCenter}>
            <PhoneRotationGraphic />
            <Text style={styles.darkHeadingH1}>Xoay ngang điện thoại</Text>
            <Text style={styles.darkSubtitle}>
              Màn hình tự chuyển khi máy đã nằm ngang trên chân máy.
            </Text>
          </View>
          <View style={styles.actionBlock}>
            <Button
              label="Tiếp tục"
              onPress={props.onContinue}
              disabled={!props.isLandscape}
            />
          </View>
        </View>
      );
      break;

    case 'UI-04c':
      content = (
        <View style={styles.landscapeHudLayout}>
          <View style={styles.resourceLoadingCard}>
            <Text style={styles.darkHeadingH1}>Đang chuẩn bị mô phỏng…</Text>
            {/* Progress bar (60% filled) */}
            <View style={styles.progressBarTrack}>
              <View style={styles.progressBarFill} />
            </View>
            <View style={styles.progressMetaRow}>
              <Text style={styles.progressMetaText}>Tiến độ mô phỏng minh họa: 60%</Text>
              <Text style={styles.progressPercentText}>60%</Text>
            </View>
            <Text style={styles.honestSimulatedNote}>
              Bản mô phỏng: kiểm tra tài nguyên cục bộ trên máy, không tải mô hình AI bên ngoài.
            </Text>
          </View>

          {props.preparing === false ? (
            <View style={styles.actionBlock}>
              <Button label="Thử lại" onPress={props.onContinue} />
            </View>
          ) : null}

          {/* Landscape footer */}
          <View style={styles.landscapeFooterRow}>
            <Text style={styles.landscapeFooterText}>Công cụ luyện tập · Gặp thật gọi 115</Text>
            <Text style={styles.landscapeFooterText}>Video không rời khỏi máy</Text>
          </View>
        </View>
      );
      break;

    case 'UI-05':
    case 'UI-05b': {
      const isLocking = screen === 'UI-05b';
      return (
        <View style={[styles.root, styles.landscapeDarkRoot]}>
          {preview ? <View style={StyleSheet.absoluteFill}>{preview}</View> : null}
          <ScrollView
            contentContainerStyle={styles.landscapeScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
          >
            <View style={styles.calibrationHudContainer}>
              {/* Top Row: Checklist on left, Visual Stick Figure & Locking circle on right */}
              <View style={styles.calibrationTopRow}>
                {/* Left Column: Title, Subtitle, 3 Checklist items, and Continue CTA */}
                <View style={styles.calibrationChecklistCol}>
                  <Text style={styles.calibrationTitle}>Căn chỉnh</Text>
                  <Text style={styles.srOnly}>Căn chỉnh khung tập</Text>
                  <Text style={styles.calibrationSubtitle}>
                    Tự kiểm tra và chọn từng mục. Đây là mô phỏng, không phải phát hiện bằng AI.
                  </Text>
                  <View style={styles.checklistGroup}>
                    {checksList.map(item => {
                      const checked = checks[item.key] === true;
                      return (
                        <Pressable
                          key={item.key}
                          accessibilityRole="button"
                          accessibilityLabel={`${checked ? 'Đã chọn' : 'Chưa chọn'}: ${item.label}`}
                          onPress={() => props.onToggleCheck?.(item.key)}
                          style={({ pressed }) => [
                            styles.checkItemRow,
                            checked && styles.checkItemRowChecked,
                            pressed && styles.checkItemRowPressed,
                          ]}
                        >
                          <View style={[styles.checkDotBadge, checked ? styles.checkDotDone : styles.checkDotPending]}>
                            <Text style={checked ? styles.checkDotDoneText : styles.checkDotPendingText}>
                              {checked ? '✓' : '!'}
                            </Text>
                          </View>
                          <Text style={[styles.checkItemLabel, checked && styles.checkItemLabelChecked]}>
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {/* Manual Continue Button placed compactly in left column */}
                  <Button
                    label="Tiếp tục"
                    onPress={props.onContinue}
                    disabled={!ready || (isLocking && props.preparing === true)}
                    style={styles.calibrationContinueBtn}
                    textStyle={styles.calibrationContinueBtnText}
                  />
                </View>

                {/* Right / Center Area: Visual Guide and Locking circle */}
                <View style={styles.calibrationVisualCol}>
                  <StickFigureGuide isLocked={isLocking} />
                  {isLocking ? (
                    <View style={styles.lockingCircleRing}>
                      <Text style={styles.lockingCircleText}>Giữ{'\n'}nguyên</Text>
                      <Text style={styles.srOnly}>◉ Đang khóa vị trí · mô phỏng</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Bottom Prompt Banner */}
              <View style={styles.calibrationPromptBanner}>
                <Text style={isLocking ? styles.promptTextSuccess : styles.promptTextWarning}>
                  {isLocking
                    ? '“Giữ nguyên… Đã khóa vị trí búp bê. Đừng dịch máy trong lúc tập.”'
                    : '“Lùi máy ra một chút, tôi chưa thấy vai bạn.”'}
                </Text>
              </View>

              {/* Footer */}
              <View style={styles.landscapeFooterRow}>
                <Text style={styles.landscapeFooterText}>Công cụ luyện tập · Gặp thật gọi 115</Text>
                <Text style={styles.landscapeFooterText}>
                  {isLocking ? 'Đủ 3 điều kiện liên tục 2 giây thì tự chuyển' : 'Video không rời khỏi máy'}
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      );
    }

    case 'UI-06':
      return (
        <View style={[styles.root, styles.landscapeDarkRoot]}>
          {preview ? <View style={[StyleSheet.absoluteFill, { opacity: 0.6 }]}>{preview}</View> : null}
          <ScrollView
            contentContainerStyle={styles.landscapeScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
          >
            <View style={styles.countdownHudContainer}>
              <View style={styles.countdownMainRow}>
                {/* Left: Scenario Briefing */}
                <View style={styles.scenarioBriefCol}>
                  <View style={styles.scenarioTagPill}>
                    <Text style={styles.scenarioTagText}>TÌNH HUỐNG</Text>
                  </View>
                  <Text style={styles.scenarioHeadingText}>
                    {scenario === 'seizure'
                      ? 'Bé đang lên cơn co giật trên sàn nhà. Người nhà hoảng loạn.'
                      : 'Bé 5 tuổi vừa được kéo lên từ hồ bơi. Bé không phản ứng.'}
                  </Text>
                  <Text style={styles.scenarioAudioStatus}>Kịch bản mô phỏng trước phiên tập</Text>
                </View>

                {/* Right: Giant Countdown Timer Ring */}
                <View style={styles.countdownRingCol}>
                  <View style={styles.countdownGiantRing}>
                    <Text
                      accessibilityLabel={`Đếm ngược ${props.countdown ?? 3}`}
                      style={styles.countdownGiantNumber}
                    >
                      {props.countdown ?? 3}
                    </Text>
                  </View>
                </View>
              </View>

              {!props.countdown ? (
                <View style={styles.countdownActionRow}>
                  <Button label="Tiếp tục" onPress={props.onContinue} style={styles.countdownContinueBtn} />
                </View>
              ) : null}

              {/* Footer */}
              <View style={styles.landscapeFooterRow}>
                <Text style={styles.landscapeFooterText}>Công cụ luyện tập · Gặp thật gọi 115</Text>
                <Text style={styles.landscapeFooterText}>Bắt đầu sau đếm ngược</Text>
              </View>
            </View>
          </ScrollView>
        </View>
      );

    case 'UI-10a':
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            <Badge text="BẢN DEMO" tone="warning" />
            <Text style={styles.screenHeadingH1}>Co giật: cần 2 người</Text>
            <Text style={styles.screenSubtitle}>
              Một người đóng vai đang co giật, một người tập sơ cứu. Mô phỏng kịch bản có lỗi đưa vật vào miệng.
            </Text>

            <View style={styles.cardContainer}>
              <View style={styles.stepItem}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>1</Text>
                </View>
                <Text style={styles.stepLabel}>Người đóng vai nằm trên sàn, mặt hướng về máy</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>2</Text>
                </View>
                <Text style={styles.stepLabel}>Đặt máy như bài Đuối nước, thấy rõ đầu người đóng vai</Text>
              </View>
              <View style={styles.stepItem}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>3</Text>
                </View>
                <Text style={styles.stepLabel}>Người tập cầm thìa nhựa, thử đưa lại gần miệng</Text>
              </View>
            </View>

            <View style={styles.noticeCallout}>
              <Text style={styles.noticeCalloutText}>
                <Text style={styles.boldText}>An toàn khi tập: </Text>
                chỉ đưa thìa lại gần, không đưa thật vào miệng. Dùng thìa nhựa.
              </Text>
            </View>
          </View>
          <View style={styles.actionBlock}>
            <Button label="Bắt đầu demo" onPress={props.onContinue}>
              <Text style={styles.primaryButtonText}>Bắt đầu demo</Text>
              <Text style={styles.srOnly}>Tiếp tục</Text>
            </Button>
          </View>
        </View>
      );
      break;

    default:
      content = (
        <View style={styles.screenLayout}>
          <View style={styles.mainBlock}>
            <Text style={styles.screenHeadingH2}>Lớp học</Text>
            <Text style={styles.screenSubtitle}>Tham gia lớp và mã học viên sẽ có sau.</Text>
            <View style={styles.cardContainer}>
              <Text style={styles.guideBody}>
                Tính năng quản lý lớp học, chia trạm thực hành và bảng kết quả dành cho huấn luyện viên sẽ được triển khai trong giai đoạn sau.
              </Text>
            </View>
          </View>
          <View style={styles.actionBlock}>
            <Button label="Tham gia lớp · Sắp có" disabled />
          </View>
        </View>
      );
  }

  return (
    <View style={[styles.root, isDarkCanvas && styles.darkRoot]}>
      {preview ? <View style={StyleSheet.absoluteFill}>{preview}</View> : null}
      {props.onBack && screen !== 'UI-01' && !isLandscapeRegion ? (
        <View style={[styles.topNav, isDarkCanvas && styles.darkTopNav]}>
          <Button
            label="← Quay lại"
            variant="quiet"
            onPress={props.onBack}
            style={styles.backBtn}
            textStyle={isDarkCanvas ? styles.darkBackBtnText : styles.backBtnText}
          />
        </View>
      ) : null}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.column}>{content}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.menu,
  },
  darkRoot: {
    backgroundColor: colors.training,
  },
  landscapeDarkRoot: {
    backgroundColor: 'transparent',
  },
  topNav: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxs,
    paddingBottom: spacing.xxs,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.menu,
  },
  darkTopNav: {
    backgroundColor: colors.training,
  },
  backBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  backBtnText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '600',
  },
  darkBackBtnText: {
    color: colors.onDark,
    fontSize: 15,
    fontWeight: '600',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  column: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flex: 1,
  },
  screenLayout: {
    flex: 1,
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  mainBlock: {
    gap: spacing.md,
  },
  darkMainBlockCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xxl,
    textAlign: 'center',
  },
  actionBlock: {
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  logoBox: {
    width: dimensions.logoBox,
    height: dimensions.logoBox,
    borderRadius: radii.logoBox,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: dimensions.logoBox,
    height: dimensions.logoBox,
  },
  iconBoxCamera: {
    width: dimensions.iconBox,
    height: dimensions.iconBox,
    borderRadius: radii.iconBox,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconCamera: {
    width: 34,
    height: 34,
  },
  iconBoxWarning: {
    width: dimensions.iconBox,
    height: dimensions.iconBox,
    borderRadius: radii.iconBox,
    backgroundColor: colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconWarning: {
    width: 34,
    height: 34,
  },
  screenHeadingH1: {
    color: colors.ink,
    fontSize: typography.menuTitle,
    lineHeight: typography.lineHeight.menuTitle,
    fontWeight: '700',
  },
  screenHeadingH2: {
    color: colors.ink,
    fontSize: typography.screenTitle,
    lineHeight: typography.lineHeight.screenTitle,
    fontWeight: '700',
  },
  darkHeadingH1: {
    color: colors.white,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '800',
    textAlign: 'center',
  },
  screenSubtitleLg: {
    color: colors.muted,
    fontSize: typography.bodyLg,
    lineHeight: typography.lineHeight.bodyLg,
    fontWeight: '400',
  },
  screenSubtitle: {
    color: colors.muted,
    fontSize: typography.body,
    lineHeight: typography.lineHeight.body,
    fontWeight: '400',
  },
  darkSubtitle: {
    color: '#CBD5E1',
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '400',
    textAlign: 'center',
    maxWidth: 320,
  },
  breadcrumbText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  threeStepCard: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
    gap: 14,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepBadge: {
    width: dimensions.stepBadge,
    height: dimensions.stepBadge,
    borderRadius: radii.stepBadge,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.brand,
  },
  stepLabel: {
    flex: 1,
    fontSize: typography.stepLabel,
    lineHeight: typography.lineHeight.stepLabel,
    color: colors.ink,
    fontWeight: '400',
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: typography.bodyLg,
    fontWeight: '700',
    textAlign: 'center',
  },
  primaryButtonBold: {
    color: colors.white,
    fontSize: typography.bodyLg,
    fontWeight: '800',
  },
  secondaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xxs,
  },
  quietAccessBtn: {
    minHeight: dimensions.minimumTouchTarget,
    paddingHorizontal: spacing.sm,
  },
  quietAccessText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  disabledAccessText: {
    color: colors.disabled,
    fontSize: 14,
    fontWeight: '500',
  },
  cardContainer: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
    gap: 14,
  },
  privacyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkPill: {
    backgroundColor: colors.brandPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkPillText: {
    color: colors.brandPillText,
    fontSize: 12,
    fontWeight: '700',
  },
  privacyDescription: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
    fontWeight: '400',
  },
  boldText: {
    fontWeight: '700',
    color: colors.ink,
  },
  secondaryBtn: {
    marginTop: spacing.xs,
  },
  guideCard: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
    gap: spacing.xs,
  },
  guideHeading: {
    fontSize: typography.cardHeading,
    lineHeight: typography.lineHeight.cardHeading,
    fontWeight: '700',
    color: colors.ink,
  },
  guideBody: {
    fontSize: typography.bodySmall,
    lineHeight: typography.lineHeight.bodySmall,
    color: colors.muted,
  },
  noticeCallout: {
    backgroundColor: colors.warningLight,
    padding: spacing.sm,
    borderRadius: radii.small,
  },
  noticeCalloutText: {
    color: colors.warningDark,
    fontSize: typography.bodySmall,
  },

  /* UI-03 Selection Styles */
  drowningCard: {
    backgroundColor: colors.brand,
    borderRadius: radii.card,
    padding: 18,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drowningCardTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
  },
  readyPill: {
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.round,
  },
  readyPillText: {
    color: colors.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  drowningCardDescription: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 14,
    lineHeight: 20,
  },
  drowningMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  drowningMetaText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    fontWeight: '500',
  },
  emeraldSelectBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderWidth: 1,
    minHeight: 44,
    marginTop: 4,
  },
  emeraldSelectBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  seizureCard: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
    gap: 8,
  },
  seizureCardTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '700',
  },
  demoPill: {
    backgroundColor: colors.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.round,
  },
  demoPillText: {
    color: colors.warningDark,
    fontSize: 12,
    fontWeight: '700',
  },
  seizureCardDescription: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  seizureMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  seizureMetaText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.muted,
  },
  secondarySelectBtn: {
    minHeight: 44,
    marginTop: 4,
  },
  soonCard: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
    opacity: 0.6,
  },
  soonCardTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '600',
  },
  soonPill: {
    backgroundColor: colors.soonBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.round,
  },
  soonPillText: {
    color: colors.soonText,
    fontSize: 12,
    fontWeight: '700',
  },
  disabledSoonBtn: {
    minHeight: 48,
  },
  footerNoteText: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    marginVertical: spacing.xs,
  },

  /* UI-04 Diagram and Setup Styles */
  diagramContainer: {
    height: 240,
    backgroundColor: '#F8FAFC',
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  diagramTopLeftLabel: {
    position: 'absolute',
    top: 12,
    left: 14,
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
  },
  diagramDollWrapper: {
    position: 'absolute',
    top: 24,
    right: 50,
    alignItems: 'center',
  },
  diagramDollHead: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FCD34D',
  },
  diagramDollBody: {
    width: 40,
    height: 84,
    borderRadius: 14,
    backgroundColor: '#FDE68A',
    marginTop: -2,
  },
  diagramDollLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
    marginTop: 4,
  },
  diagramUserWrapper: {
    position: 'absolute',
    top: 60,
    right: 140,
    alignItems: 'center',
  },
  diagramUserBody: {
    width: 30,
    height: 54,
    borderRadius: 15,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diagramUserHead: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#0B7A6B',
  },
  diagramUserLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 6,
  },
  diagramTripodWrapper: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  diagramPhone: {
    width: 38,
    height: 22,
    borderRadius: 5,
    backgroundColor: '#0B1220',
    transform: [{ rotate: '-45deg' }],
  },
  diagramAngleBadge: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.brand,
  },
  diagramDistanceLabel: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  diagramBottomCaption: {
    position: 'absolute',
    bottom: 8,
    left: 14,
    fontSize: 12,
    color: '#475569',
  },
  setupStepsCard: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 16,
    gap: 12,
  },
  setupStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  setupNumberPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brandPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupNumberText: {
    color: colors.brandPillText,
    fontSize: 13,
    fontWeight: '700',
  },
  setupStepText: {
    flex: 1,
    fontSize: 15,
    color: colors.ink,
    lineHeight: 22,
  },
  speakerTestBox: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  speakerNoticeText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
  },
  speakerTestBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  speakerStatusText: {
    fontSize: 13,
    color: colors.brand,
    textAlign: 'center',
    fontWeight: '600',
  },

  /* UI-04b Rotation Styles */
  rotationGraphicBox: {
    width: 160,
    height: 140,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotationPhoneVertical: {
    width: 50,
    height: 86,
    borderRadius: 10,
    borderWidth: 4,
    borderColor: '#94A3B8',
    position: 'absolute',
    left: 16,
    top: 10,
  },
  rotationPhoneHorizontal: {
    width: 86,
    height: 50,
    borderRadius: 10,
    borderWidth: 4,
    borderColor: colors.brand,
    position: 'absolute',
    right: 12,
    bottom: 12,
  },
  rotationArrowText: {
    fontSize: 34,
    color: colors.brand,
    position: 'absolute',
    right: 24,
    top: 14,
    fontWeight: '700',
  },

  /* UI-04c Resource Preparation Styles */
  landscapeHudLayout: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    gap: spacing.lg,
  },
  resourceLoadingCard: {
    backgroundColor: colors.darkCard,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.darkBorder,
    padding: 24,
    gap: 16,
  },
  progressBarTrack: {
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressBarFill: {
    width: '60%',
    height: '100%',
    backgroundColor: colors.brand,
    borderRadius: 8,
  },
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressMetaText: {
    fontSize: 16,
    color: '#CBD5E1',
  },
  progressPercentText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  honestSimulatedNote: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: spacing.xxs,
  },
  landscapeFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
  },
  landscapeFooterText: {
    fontSize: 12,
    color: '#94A3B8',
  },

  /* UI-05 / UI-05b Calibration HUD Styles */
  landscapeScrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    justifyContent: 'center',
  },
  calibrationHudContainer: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 4,
  },
  calibrationTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  calibrationChecklistCol: {
    width: 290,
    gap: 4,
  },
  calibrationTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
  },
  calibrationSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    lineHeight: 15,
    marginBottom: 4,
  },
  checklistGroup: {
    gap: 4,
  },
  checkItemRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: radii.small,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  checkItemRowChecked: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderColor: 'rgba(34, 197, 94, 0.4)',
    borderWidth: 1,
  },
  checkItemRowPressed: {
    opacity: 0.85,
  },
  checkDotBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDotDone: {
    backgroundColor: colors.positive,
  },
  checkDotPending: {
    backgroundColor: '#F59E0B',
  },
  checkDotDoneText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  checkDotPendingText: {
    color: '#451A03',
    fontSize: 12,
    fontWeight: '800',
  },
  checkItemLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  checkItemLabelChecked: {
    color: colors.white,
  },
  calibrationContinueBtn: {
    marginTop: 8,
    minHeight: 44,
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.control,
    alignSelf: 'flex-start',
  },
  calibrationContinueBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  calibrationVisualCol: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
    minHeight: 165,
  },
  stickFigureContainer: {
    width: 360,
    height: 165,
    position: 'relative',
  },
  figureWrapper: {
    position: 'absolute',
    left: 45,
    bottom: 10,
    width: 90,
    height: 145,
  },
  figureHeadClipped: {
    width: 28,
    height: 14,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 3.5,
    borderColor: '#22D3EE',
    borderTopWidth: 0,
    position: 'absolute',
    top: 0,
    left: 24,
  },
  figureHeadLocked: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3.5,
    borderColor: '#22D3EE',
    position: 'absolute',
    top: 6,
    left: 25,
  },
  figureTorsoClipped: {
    width: 3.5,
    height: 65,
    backgroundColor: '#22D3EE',
    position: 'absolute',
    top: 14,
    left: 36,
  },
  figureTorsoLocked: {
    width: 3.5,
    height: 58,
    backgroundColor: '#22D3EE',
    position: 'absolute',
    top: 32,
    left: 36,
  },
  figureShoulderDotLeft: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
    top: 36,
    left: 18,
  },
  figureShoulderDotRight: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
    top: 36,
    left: 52,
  },
  figureArmLeft: {
    width: 3.5,
    height: 48,
    backgroundColor: '#22D3EE',
    position: 'absolute',
    top: 36,
    left: 22,
    transform: [{ rotate: '-35deg' }],
  },
  figureArmRight: {
    width: 3.5,
    height: 58,
    backgroundColor: '#22D3EE',
    position: 'absolute',
    top: 36,
    left: 48,
    transform: [{ rotate: '42deg' }],
  },
  figureLegBack: {
    width: 3.5,
    height: 52,
    backgroundColor: '#22D3EE',
    position: 'absolute',
    top: 76,
    left: 22,
    transform: [{ rotate: '-25deg' }],
  },
  figureLegKnee: {
    width: 3.5,
    height: 52,
    backgroundColor: '#22D3EE',
    position: 'absolute',
    top: 76,
    left: 46,
    transform: [{ rotate: '25deg' }],
  },
  targetBox: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    width: 220,
    height: 90,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetBoxDashed: {
    borderWidth: 3,
    borderColor: '#22C55E',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(34, 197, 94, 0.05)',
  },
  targetBoxLocked: {
    borderWidth: 3,
    borderColor: '#22C55E',
    borderStyle: 'solid',
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
  },
  dollPill: {
    width: 140,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#FDE68A',
    opacity: 0.9,
  },
  targetGuideText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4ADE80',
    marginTop: 4,
  },
  lockingWrapper: {
    position: 'absolute',
    top: 4,
    right: 12,
    alignItems: 'center',
    gap: 4,
  },
  lockingCircleRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 6,
    borderColor: '#22C55E',
    backgroundColor: '#0B1220',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockingCircleText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
    textAlign: 'center',
    lineHeight: 16,
  },
  lockingStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4ADE80',
    textAlign: 'center',
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  calibrationPromptBanner: {
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptTextWarning: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
    color: '#FBBF24',
    textAlign: 'center',
  },
  promptTextSuccess: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
    color: '#4ADE80',
    textAlign: 'center',
  },

  /* UI-06 Countdown HUD Styles */
  countdownHudContainer: {
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
    gap: spacing.md,
  },
  countdownMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.darkCard,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.darkBorder,
    padding: 24,
    gap: spacing.lg,
  },
  scenarioBriefCol: {
    flex: 3,
    gap: 12,
  },
  scenarioTagPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.round,
  },
  scenarioTagText: {
    color: colors.warningDark,
    fontSize: 12,
    fontWeight: '800',
  },
  scenarioHeadingText: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '800',
    color: colors.white,
  },
  scenarioAudioStatus: {
    fontSize: 15,
    color: '#94A3B8',
  },
  countdownRingCol: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownGiantRing: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 10,
    borderColor: colors.brand,
    backgroundColor: 'rgba(15, 157, 138, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownGiantNumber: {
    fontSize: 96,
    lineHeight: 106,
    fontWeight: '800',
    color: colors.white,
    textAlign: 'center',
  },
  countdownActionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  countdownContinueBtn: {
    minWidth: 180,
  },
});
