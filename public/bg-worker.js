// Worker: حيدان الخلفية بعيد على الشاشة باش التطبيق ما يتبلوكاش
import { removeBackground } from 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
self.onmessage = async (e) => {
  try {
    const blob = await removeBackground(e.data, {
      model: 'isnet_quint8',
      output: { format: 'image/png' },
      progress: (key, cur, total) => self.postMessage({ type: 'progress', key, cur, total }),
    });
    self.postMessage({ type: 'done', blob });
  } catch (err) {
    self.postMessage({ type: 'error', message: String((err && err.message) || err) });
  }
};
