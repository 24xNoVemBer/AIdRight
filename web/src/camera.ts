import type { CameraStatus } from './view-model';

export class CameraController {
  status: CameraStatus = 'idle';
  message = 'Camera chưa được bật.';
  stream: MediaStream | null = null;
  private generation = 0;

  constructor(private readonly onChange: () => void) {}

  async request(): Promise<boolean> {
    if (this.status === 'requesting') return false;
    if (this.stream) return true;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      this.status = 'unavailable';
      this.message = window.isSecureContext
        ? 'Trình duyệt không hỗ trợ camera. Hãy dùng trình duyệt khác.'
        : 'Camera cần HTTPS hoặc localhost. Hãy mở địa chỉ HTTPS tin cậy.';
      this.onChange();
      return false;
    }
    const requestGeneration = ++this.generation;
    this.status = 'requesting';
    this.message = 'Đang yêu cầu camera. Hãy chọn quyền trong trình duyệt.';
    this.onChange();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: 'environment' } },
      });
      if (requestGeneration !== this.generation) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }
      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack || videoTrack.readyState === 'ended') {
        stream.getTracks().forEach((track) => track.stop());
        throw new DOMException('No usable video track', 'NotFoundError');
      }
      this.stream = stream;
      videoTrack.addEventListener('ended', () => {
        if (this.stream !== stream) return;
        this.stop();
        this.status = 'error';
        this.message = 'Camera đã ngắt. Hãy thử lại camera.';
        this.onChange();
      }, { once: true });
      this.status = 'ready';
      this.message = 'Camera đã sẵn sàng. Chỉ xem trước; chưa có nhận diện AI.';
      this.onChange();
      return true;
    } catch (error) {
      if (requestGeneration !== this.generation) return false;
      const name = error instanceof DOMException ? error.name : '';
      this.status = name === 'NotAllowedError' ? 'denied'
        : name === 'NotFoundError' ? 'unavailable' : 'error';
      this.message = name === 'NotAllowedError'
        ? 'Quyền camera bị từ chối. Mở quyền camera trong cài đặt trang rồi thử lại.'
        : name === 'NotFoundError'
          ? 'Không tìm thấy camera khả dụng. Kết nối camera rồi thử lại.'
          : 'Không mở được camera. Đóng ứng dụng khác đang dùng camera rồi thử lại.';
      this.onChange();
      return false;
    }
  }

  stop(): void {
    this.generation++;
    const stream = this.stream;
    this.stream = null;
    stream?.getTracks().forEach((track) => track.stop());
    this.status = 'idle';
    this.message = 'Camera chưa được bật.';
  }
}
