# MY TRAVEL STORY

사진과 생각을 모아 나만의 여행 에세이로 만드는 개인 여행 아카이브 MVP. Netlify 배포용 패키지입니다.

## 기능
- 여행 생성 및 여행별 아카이브
- 사진·장소·날짜·생각·메모 저장
- IndexedDB 기반 로컬 저장(같은 브라우저/기기에서 유지)
- 여행별 타임라인
- AI 여행 비서 채팅 및 Claude API 연결
- 여행 기록을 바탕으로 에세이 초안 생성
- 브라우저 인쇄 기능을 통한 PDF 저장
- (0.2) 기록 수정·삭제, 여행 삭제, 백업 불러오기(복원)
- (0.2) 사진 자동 압축(최대 1600px), 대화 기록 복원·맥락 유지, 에세이 소제목 렌더링·직접 다듬기·저장 초안 목록

## Netlify 배포
1. 이 폴더의 내용을 새 GitHub 저장소(예: `my-travel-story`)에 업로드합니다.
2. Netlify에서 **Add new project → Import an existing project**를 선택합니다.
3. GitHub를 연결하고 `my-travel-story` 저장소를 선택합니다.
4. `netlify.toml`이 빌드 및 함수 경로를 설정하므로 Publish directory는 `.`로, Functions directory는 `netlify/functions`로 둡니다.
5. Deploy를 실행합니다.

## Claude AI 연결
Netlify 사이트의 **Project configuration → Environment variables**에서 다음 변수를 추가한 뒤 재배포합니다.

- `ANTHROPIC_API_KEY`: Anthropic API 키
- `ANTHROPIC_MODEL` (선택): 사용할 Claude 모델. 기본값은 코드에 지정된 모델입니다.

API 키를 코드나 GitHub 저장소에 넣지 마세요. Netlify 환경 변수로만 등록해야 합니다.

## 데이터와 개인정보
현재 버전은 사진과 여행 기록을 브라우저 IndexedDB에 저장합니다. 따라서 같은 브라우저·기기에서 이용해야 하며, 브라우저 데이터 삭제 시 기록이 사라질 수 있습니다. 중요한 기록은 별도로 백업해야 합니다. 여러 기기에서 쓰려면 ☁ 클라우드(Supabase Auth + Storage)로 계정별 백업을 저장·불러올 수 있습니다(0.4~). 항목 단위 실시간 동기화와 삭제 반영(Supabase Database)은 다음 개발 단계입니다.

AI 기능 사용 시 사용자가 보낸 질문과 선택된 여행 기록이 Anthropic API로 전송됩니다. 민감한 개인정보는 기록하지 않는 것을 권장합니다.


## 0.3 변경
- 한 기록에 사진 여러 장 첨부, 개별 제거, 클릭하면 확대 보기 (기존 단일 사진 기록과 호환)

## 0.4 클라우드 저장 (Supabase)
1. Supabase 프로젝트를 만들고 Authentication → URL Configuration에 배포 주소를 Site URL로 등록합니다.
2. SQL Editor에서 실행:
```sql
insert into storage.buckets (id, name, public) values ('backups', 'backups', false) on conflict do nothing;
create policy "own backups select" on storage.objects for select using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own backups insert" on storage.objects for insert with check (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own backups update" on storage.objects for update using (bucket_id = 'backups' and (storage.foldername(name))[1] = auth.uid()::text);
```
3. Netlify 환경 변수에 `SUPABASE_URL`, `SUPABASE_ANON_KEY`(공개용 anon 키)를 등록하고 재배포합니다. service_role 키는 절대 넣지 마세요.
4. 상단 ☁ 클라우드에서 이메일 로그인 후 저장/불러오기. 불러오기는 최신 수정 항목 기준 병합이며 삭제는 동기화되지 않습니다. 사진이 많으면 파일이 커지므로 Supabase 업로드 한도(무료 50MB)를 확인하세요.

## 0.6 여행 계획서
- 날짜별 일정(시간·장소·비용), 예산 대비 예상 비용 합계, 준비물 체크리스트, 인쇄/PDF, 계획서→여행 기록 시작
- AI 켜짐: 일정·준비물 초안 제안(영업시간·가격은 직접 확인 필요) / 꺼짐: 기본 준비물만 채움
- 계획서는 백업·클라우드 저장에도 포함됩니다.

## 0.7 항공권·숙박 검색
여행 계획서에서 여행지·날짜·인원을 Google Flights, Booking.com, Google 숙소 검색, Google 지도로 넘겨 검색합니다. API 키나 서버 설정은 필요 없으며, 가격·잔여석은 각 사이트에서 확인합니다. 항공권·숙소 메모는 계획서와 인쇄본에 포함됩니다.

## 0.8 나의 지도
순간 기록의 '장소'를 지도에 표시합니다(Leaflet + OpenStreetMap, API 키 불필요). 처음 보는 장소는 Nominatim으로 위치를 찾아 기록에 저장하므로 이후에는 즉시 표시됩니다. 못 찾은 장소는 칩을 누르고 지도를 클릭해 직접 지정합니다. 여행별 필터와 날짜순 이동 경로 선을 지원합니다. 장소 이름이 OpenStreetMap 서버로 전송되며, 사진 등 다른 데이터는 전송되지 않습니다.

## 0.9 비밀번호 로그인
☁ 클라우드에서 이메일+비밀번호 회원가입/로그인을 지원합니다(이메일 링크 로그인도 유지). Supabase에서 이메일 인증이 켜져 있으면 가입 후 인증 메일의 링크를 한 번 눌러야 합니다.

## 1.0 비밀번호 변경
로그인 상태에서 새 비밀번호로 변경할 수 있고, 비밀번호를 잊었을 땐 재설정 메일을 받을 수 있습니다. 재설정 링크가 앱으로 돌아오려면 Supabase Authentication → URL Configuration에 배포 주소를 Site URL/Redirect URLs로 등록해야 하며, 기본 메일 발송은 시간당 한도가 작습니다.

## 1.1 에세이에 아카이브 사진 넣기
에세이 편집실에서 선택한 여행의 사진(여러 장 첨부 포함)을 골라 에세이 본문에 문단 사이로 자동 배치합니다. 장소 이름이 캡션이 되고, 인쇄/PDF에도 포함되며, 초안 저장 시 선택한 사진이 함께 기억됩니다(사진 원본은 중복 저장하지 않음).

## 1.2 사진 위치 조정
에세이 본문의 각 사진 아래 ▲ 위로 / ▼ 아래로 / 제거 버튼으로 문단 단위 위치를 옮길 수 있습니다(맨 앞까지 가능). 위치는 초안 저장에 함께 기억되고, 인쇄/PDF에서는 버튼이 숨겨집니다.

## 1.3
- 에세이 편집실: 글자 크기 슬라이더(11~22px, 인쇄/저장 반영), 사진별 크기(－ 작게 / ＋ 크게, 100~40%) 조절
- 나의 지도: 같은 장소는 하나의 점으로 묶고, 점을 누르면 해당 장소의 사진 갤러리·기록 요약이 지도 아래에 열림(사진 클릭 시 확대)

## 1.4 여행 데이터 축적
6개 영역(여행·장소·경험·생각·지식·변화) 데이터를 기록 입력 시 함께 축적합니다. 여행: 국가·도시·종료일·동행자(여행 정보 수정 가능). 장소: 주소(+지도·사진). 경험: 사건·사람·음식·감각. 생각: 질문·깨달음·인상적인 문장. 지식: 역사·문화·예술·건축. 변화: 생각의 변화·새로운 실천. '나의 데이터'에서 영역별 누적 현황·입력률을 보고 CSV로 내보내며, 입력한 내용은 AI 대화·에세이 생성에도 반영됩니다.

## 1.5 플립북 전자책
사용자의 플립북 eBook 메이커를 앱에 통합했습니다. 에세이 편집실의 '📘 전자책으로 보기'로 에세이(문단·선택한 사진)를 책장 넘기는 전자책으로 바로 만들거나, 전자책 메뉴에서 '인쇄/PDF로 저장'으로 만든 PDF를 불러올 수 있습니다. 같은 Supabase 프로젝트의 ebook_books 테이블·ebook-pages 버킷을 사용하며, ☁ 클라우드 로그인 후 저장·공유(?b=책ID 링크)가 가능합니다.
