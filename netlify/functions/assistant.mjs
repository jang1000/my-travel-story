export default async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ error: 'AI_NOT_CONFIGURED' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const { message, trips, mode, title, trip, tone } = body;
    const context = String(body.context || '').slice(0, 12000);
    const past = (Array.isArray(body.history) ? body.history : []).slice(-8)
      .map((h) => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.text || '').slice(0, 1500) }));
    while (past.length && past[0].role !== 'user') past.shift();
    const system = '당신은 개인 여행 에세이를 돕는 섬세한 한국어 인터뷰어이자 편집자입니다. 사용자가 제공하지 않은 감정, 사건, 장소 정보를 사실처럼 만들어내지 마세요. 질문을 통해 기억을 구체화하고, 사용자의 표현과 관점을 존중하세요. 과장된 수사와 상투적인 감동 문구를 피하고, 구체적인 장면과 사유를 살리세요. 원본 기록과 AI의 해석을 구분하세요.';

    let prompt;
    if (mode === 'plan') {
      prompt = `다음 조건으로 여행 일정 초안을 JSON으로만 출력하세요(설명·코드블록 금지). 조건: ${JSON.stringify(body.plan || {})}. 형식: {"days":[{"items":[{"time":"09:00","title":"...","cost":""}]}],"checklist":["..."]}. days 길이는 dayCount와 같게, 하루 3~5개 일정, 비용을 모르면 빈 문자열, 확정되지 않은 영업시간·가격·예약 정보는 쓰지 마세요. 일반적인 추천 초안입니다.`;
    } else if (mode === 'essay') {
      prompt = `다음 여행 기록만 근거로 여행 에세이 초안을 작성하세요. 문체: ${tone || '담백하고 사려 깊은 문체'}. 제목: ${title || '여행의 기록'}. 여행 정보: ${JSON.stringify(trip || {})}. 기록:\n${context || '(기록 없음)'}\n\n요구사항: 1) 한국어 에세이 2) 도입-장면별 본문-마무리 흐름 3) 기록에 없는 사실·감정·대화 창작 금지 4) 기록이 부족한 부분은 억지로 채우지 말 것 5) 장소별 기록을 자연스럽게 연결하되 사용자의 생각을 중심에 둘 것 6) 소제목은 3~5개 이내. 책에 실을 수 있는 초안으로 작성하세요.`;
    } else {
      prompt = `사용자 메시지: ${message || ''}\n\n기존 여행 기록 참고(기록에 있는 내용만 활용):\n${context || '(아직 저장된 기록 없음)'}\n\n여행 목록: ${JSON.stringify(trips || [])}\n\n답변 지침: 먼저 사용자의 말을 짧게 반영한 뒤, 기억을 더 구체화하는 질문을 하나만 하세요. 여행자가 직접 경험한 것과 AI의 추측을 혼동하지 마세요. 2~5문장 정도의 자연스러운 한국어로 답하세요.`;
    }

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
        max_tokens: mode === 'essay' ? 3500 : mode === 'plan' ? 2500 : 700,
        system,
        messages: [...(mode === 'essay' || mode === 'plan' ? [] : past), { role: 'user', content: prompt }]
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return Response.json({ error: data.error?.message || 'AI request failed' }, { status: upstream.status });
    }
    const reply = (data.content || []).filter((item) => item.type === 'text').map((item) => item.text).join('\n');
    return Response.json({ reply });
  } catch {
    return Response.json({ error: 'AI service error' }, { status: 500 });
  }
};
