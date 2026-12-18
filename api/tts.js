export default async function handler(req, res) {
    // Chỉ cho phép phương thức POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { text, voiceName = 'Aoede' } = req.body || {};

    // Chặn request rỗng hoặc quá dài để tránh bị spam API
    if (!text || text.length > 1000) {
        return res.status(400).json({ error: 'Nội dung không hợp lệ' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên Vercel' });
    }

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{
            parts: [{
                text: `Đọc bằng giọng giáo viên tiếng Việt truyền cảm, tự nhiên, thân thiện và rõ ràng: ${text}`
            }]
        }],
        generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName }
                }
            }
        }
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errText = await response.text();
            return res.status(response.status).json({ error: errText });
        }

        const result = await response.json();
        const part = result?.candidates?.[0]?.content?.parts?.[0];
        const audioData = part?.inlineData?.data;
        const mimeType = part?.inlineData?.mimeType || 'audio/pcm;rate=24000';

        if (!audioData) {
            return res.status(500).json({ error: 'Không nhận được dữ liệu âm thanh từ Gemini' });
        }

        return res.status(200).json({ audioData, mimeType });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
