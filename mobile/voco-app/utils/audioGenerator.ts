import * as FileSystem from 'expo-file-system/legacy';
import { Buffer } from 'buffer';

// Note Frequencies (C3 to C6)
export const NOTE_FREQUENCIES: { [key: string]: number } = {
    'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
    'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
    'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
    'C6': 1046.50
};

const SAMPLE_RATE = 44100;
const NUM_CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

/**
 * Generates a WAV file for a piano-like tone at the given frequency.
 * @param frequency Frequency in Hz
 * @param duration Duration in seconds
 * @returns URI of the generated WAV file
 */
export async function generatePianoTone(frequency: number, duration: number = 0.8): Promise<string> {
    const numSamples = Math.floor(SAMPLE_RATE * duration);
    const bufferSize = 44 + numSamples * 2; // Header (44) + Data (16-bit = 2 bytes per sample)
    const buffer = new Uint8Array(bufferSize);
    const view = new DataView(buffer.buffer);

    // --- WAV Header ---
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true); // File size - 8
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, NUM_CHANNELS, true); // NumChannels
    view.setUint32(24, SAMPLE_RATE, true); // SampleRate
    view.setUint32(28, SAMPLE_RATE * NUM_CHANNELS * 2, true); // ByteRate
    view.setUint16(32, NUM_CHANNELS * 2, true); // BlockAlign
    view.setUint16(34, BITS_PER_SAMPLE, true); // BitsPerSample
    writeString(view, 36, 'data');
    view.setUint32(40, numSamples * 2, true); // Subchunk2Size

    // --- Audio Synthesis (Piano Simulation) ---
    // Piano characteristics:
    // - Fast attack, slow exponential decay
    // - Rich harmonics (overtones)

    for (let i = 0; i < numSamples; i++) {
        const t = i / SAMPLE_RATE;

        // 1. Envelope (ADSR-ish)
        // Attack: 0.01s, Decay: Exponential
        let envelope = 0;
        if (t < 0.01) {
            envelope = t / 0.01;
        } else {
            envelope = Math.exp(-3 * (t - 0.01)); // Decay factor 3
        }

        // 2. Waveform Synthesis
        // Fundamental frequency (Sine wave is too pure, use a mix)
        // Mix of Sine waves for harmonics: 1st (Fund), 2nd, 3rd, 4th
        const w = 2 * Math.PI * frequency * t;

        // Add some slight detuning for realism? Maybe too complex for JS loop. Keep it simple.
        let sample =
            0.6 * Math.sin(w) +             // Fundamental
            0.25 * Math.sin(2 * w) +        // 2nd Harmonic
            0.1 * Math.sin(3 * w) +         // 3rd Harmonic
            0.05 * Math.sin(4 * w);         // 4th Harmonic

        // Apply Envelope
        sample *= envelope;

        // Clip to -1.0 to 1.0
        sample = Math.max(-1, Math.min(1, sample));

        // Convert to 16-bit PCM (signed)
        // Range: -32768 to 32767
        const pcm = sample < 0 ? sample * 32768 : sample * 32767;
        view.setInt16(44 + i * 2, pcm, true);
    }

    // --- Save to File ---
    // Convert Uint8Array to Base64 string manually or use Buffer
    // React Native's Buffer polyfill is usually available or we can use a helper
    const base64 = Buffer.from(buffer).toString('base64');

    const fileName = `piano_${Math.round(frequency)}_${Math.round(duration * 1000)}.wav`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: 'base64'
    });

    return fileUri;
}

function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
}
