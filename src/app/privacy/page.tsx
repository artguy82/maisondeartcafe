import type { Metadata } from 'next';
import Link from 'next/link';
import { BUSINESS } from '@/components/legal/business';
import { LegalShell, Section, TableWrap } from '@/components/legal/LegalShell';
import styles from '@/components/legal/legal.module.css';

export const metadata: Metadata = {
  title: '개인정보 처리방침',
  description:
    "메종디아트(MAISON D'ART) 인스타그램 자동 DM 서비스(@maisondeart_ai)와 웹사이트의 개인정보 처리방침입니다. 수집 항목·이용 목적·보관 기간·삭제 방법을 안내합니다. (한국어 · English)",
  alternates: {
    canonical: BUSINESS.privacyUrl,
  },
  openGraph: {
    title: "개인정보 처리방침 · 메종디아트카페 (MAISON D'ART)",
    description:
      "인스타그램 자동 DM 서비스가 처리하는 정보와 데이터 삭제 방법을 안내합니다.",
    url: BUSINESS.privacyUrl,
    type: 'website',
    locale: 'ko_KR',
  },
};

const TOC = [
  { id: 'scope', no: '01', label: '적용 범위 및 운영 주체' },
  { id: 'data', no: '02', label: '처리하는 개인정보 항목' },
  { id: 'purpose', no: '03', label: '개인정보의 처리 목적' },
  { id: 'basis', no: '04', label: '처리의 법적 근거 및 동의' },
  { id: 'retention', no: '05', label: '보유 및 이용 기간' },
  { id: 'transfer', no: '06', label: '제3자 제공 · 처리 위탁 · 국외 이전' },
  { id: 'destruction', no: '07', label: '개인정보의 파기 절차 및 방법' },
  { id: 'security', no: '08', label: '안전성 확보 조치' },
  { id: 'rights', no: '09', label: '이용자의 권리와 행사 방법' },
  { id: 'automated', no: '10', label: '자동화된 결정에 관한 사항' },
  { id: 'cookies', no: '11', label: '쿠키 등 자동 수집 장치' },
  { id: 'children', no: '12', label: '아동의 개인정보' },
  { id: 'officer', no: '13', label: '개인정보 보호책임자' },
  { id: 'changes', no: '14', label: '방침의 변경' },
  { id: 'data-deletion', no: '15', label: '데이터 삭제 안내' },
];

const mailtoHref = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(
  '[데이터 삭제 요청] 메종디아트 인스타 자동 DM',
)}&body=${encodeURIComponent(
  '- Instagram 사용자명: @\n- 댓글 링크(또는 댓글 내용·작성 시점):\n- 삭제 범위: 이 계정의 모든 기록\n\n위 기록의 삭제를 요청합니다.',
)}`;

export default function PrivacyPage() {
  return (
    <LegalShell current="privacy">
      <header className={styles.docHead}>
        <p className={styles.eyebrow}>Privacy Policy · Legal</p>
        <h1 className={styles.h1}>개인정보 처리방침</h1>
        <p className={styles.lead}>
          메종디아트(MAISON D&apos;ART)는 인스타그램 자동 DM 서비스와 웹사이트에서 처리하는
          개인정보를 다음과 같이 안내합니다. 「개인정보 보호법」 등 관련 법령을 준수하며, 필요한
          정보만 최소한으로 처리합니다.
        </p>
        <div className={styles.metaRow}>
          <span>시행일 {BUSINESS.effectiveDateKo}</span>
          <span className={styles.metaDot} aria-hidden="true" />
          <span>버전 {BUSINESS.version}</span>
          <span className={styles.metaDot} aria-hidden="true" />
          <span>
            운영: {BUSINESS.nameKo} ({BUSINESS.brandEn})
          </span>
        </div>
        <div className={styles.langSwitch}>
          <a className={styles.langChip} href="#doc">
            한국어
          </a>
          <a className={styles.langChip} href="#english">
            English
          </a>
        </div>
      </header>

      {/* ── 핵심 요약 ─────────────────────────────────────────── */}
      <div className={styles.summary}>
        <p className={styles.summaryTitle}>한눈에 보기</p>
        <ul className={styles.summaryList}>
          <li>
            <strong>{BUSINESS.instagramHandle}</strong> 게시물에 남긴 댓글에 지정된 키워드가
            포함되면, 약속한 자료를 비공개 답장(DM)으로 보내기 위해 댓글 작성자의 Instagram
            사용자 ID·사용자명·댓글 내용 등 최소한의 정보만 처리합니다.
          </li>
          <li>광고, 제3자 판매, 프로파일링에 사용하지 않습니다.</li>
          <li>
            팔로우 여부는 메시지의 [팔로우 확인] 버튼을 누른 경우에만 확인하며, 팔로우하지
            않아도 약속한 자료는 동일하게 발송됩니다.
          </li>
          <li>
            삭제를 원하시면 이메일({BUSINESS.email}) 또는 Instagram DM으로 요청해 주세요. 본인
            확인 후 7일 이내에 삭제합니다.
          </li>
        </ul>
      </div>

      {/* ── 목차 ─────────────────────────────────────────────── */}
      <nav className={styles.toc} aria-label="목차">
        <p className={styles.tocTitle}>목차</p>
        <ol className={styles.tocList}>
          {TOC.map((item) => (
            <li key={item.id}>
              <a className={styles.tocLink} href={`#${item.id}`}>
                <span className={styles.tocNum}>{item.no}</span>
                <span>{item.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* ── 01 적용 범위 ─────────────────────────────────────── */}
      <Section id="scope" no="01" title="적용 범위 및 운영 주체">
        <p className={styles.p}>본 방침은 다음 서비스에 적용됩니다.</p>
        <ul className={styles.list}>
          <li>
            메종디아트가 운영하는 Instagram 계정 <strong>{BUSINESS.instagramHandle}</strong>의
            댓글 키워드 자동 응답·자동 DM 서비스(이하 “인스타 자동 DM 서비스”)
          </li>
          <li>
            웹사이트 <strong>maisondeartcafe.vercel.app</strong>(이하 “웹사이트”)
          </li>
        </ul>

        <h3 className={styles.h3}>운영 주체</h3>
        <TableWrap compact>
          <tbody>
            <tr>
              <th scope="row">상호</th>
              <td>
                {BUSINESS.nameKo} (브랜드명: {BUSINESS.brandKo} / {BUSINESS.brandEn})
              </td>
            </tr>
            <tr>
              <th scope="row">대표자</th>
              <td>{BUSINESS.representative}</td>
            </tr>
            <tr>
              <th scope="row">사업자등록번호</th>
              <td>{BUSINESS.registrationNumber}</td>
            </tr>
            <tr>
              <th scope="row">사업장 주소</th>
              <td>{BUSINESS.address}</td>
            </tr>
            <tr>
              <th scope="row">연락처</th>
              <td>{BUSINESS.phone}</td>
            </tr>
            <tr>
              <th scope="row">이메일</th>
              <td>{BUSINESS.email}</td>
            </tr>
            <tr>
              <th scope="row">Instagram</th>
              <td>{BUSINESS.instagramHandle}</td>
            </tr>
          </tbody>
        </TableWrap>

        <p className={styles.p}>
          Instagram과 Meta Platforms, Inc.(이하 “Meta”)는 운영자가 아니라 별도의 서비스
          제공자입니다. Instagram 앱 안에서 Meta가 처리하는 정보에는 Meta의 개인정보
          처리방침이 함께 적용됩니다.
        </p>
        <p className={styles.p}>
          웹사이트에서 네이버 예약 등 외부 서비스로 이동하는 경우에는 해당 서비스의 개인정보
          처리방침이 적용됩니다.
        </p>
      </Section>

      {/* ── 02 처리 항목 ─────────────────────────────────────── */}
      <Section id="data" no="02" title="처리하는 개인정보 항목">
        <p className={styles.p}>
          운영자는 인스타 자동 DM 서비스 제공을 위해 아래 정보를 처리합니다. 정보는 Meta의
          Instagram API(실시간 웹훅 및 하루 1회 백업 폴링)를 통해 운영자의 서버로 전달됩니다.
        </p>

        <h3 className={styles.h3}>가. 댓글 자동 응답을 위해 처리하는 정보</h3>
        <TableWrap>
          <thead>
            <tr>
              <th scope="col">항목</th>
              <th scope="col">내용</th>
              <th scope="col">수집 경로</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Instagram 사용자 ID (IGSID)</th>
              <td>Meta가 앱·계정 단위로 부여하는 댓글 작성자의 익명 식별자</td>
              <td>Meta 웹훅·API</td>
            </tr>
            <tr>
              <th scope="row">Instagram 사용자명</th>
              <td>댓글 작성자의 공개 계정 이름(username)</td>
              <td>Meta 웹훅·API</td>
            </tr>
            <tr>
              <th scope="row">댓글 ID</th>
              <td>댓글을 식별하는 번호(중복 발송 방지에 사용)</td>
              <td>Meta 웹훅·API</td>
            </tr>
            <tr>
              <th scope="row">댓글 내용</th>
              <td>키워드 매칭을 위한 댓글 텍스트</td>
              <td>Meta 웹훅·API</td>
            </tr>
            <tr>
              <th scope="row">게시물 ID</th>
              <td>댓글이 달린 게시물의 식별자</td>
              <td>Meta 웹훅·API</td>
            </tr>
            <tr>
              <th scope="row">처리 기록</th>
              <td>
                적용된 규칙, 처리 상태(발송·재안내·중복 건너뜀·키워드 불일치·실패), 오류 메시지,
                처리 시각, 모의 발송 여부, Meta API 응답 정보(메시지 ID·수신자 ID 등), 발송
                메시지 미리보기(모의 모드)
              </td>
              <td>운영자 서버 자동 생성</td>
            </tr>
          </tbody>
        </TableWrap>
        <p className={styles.note}>
          키워드가 포함되지 않은 댓글도 매칭 여부를 확인한 뒤 “키워드 불일치” 상태의 처리
          기록으로 저장됩니다.
        </p>

        <h3 className={styles.h3}>나. [팔로우 확인] 버튼을 누른 경우에만 처리하는 정보</h3>
        <p className={styles.p}>
          운영자가 2단계 안내를 켠 규칙에서는 첫 DM에 [팔로우 확인] 버튼이 표시됩니다. 이용자가
          이 버튼을 누른 경우에만 아래 정보를 확인·저장합니다.
        </p>
        <TableWrap compact>
          <thead>
            <tr>
              <th scope="col">항목</th>
              <th scope="col">내용</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">사용자 ID · 메시지 ID</th>
              <td>버튼을 누른 Instagram 사용자 ID(IGSID)와 해당 메시지 ID</td>
            </tr>
            <tr>
              <th scope="row">버튼 제목</th>
              <td>누른 버튼의 문구(예: “팔로우 확인”)</td>
            </tr>
            <tr>
              <th scope="row">사용자명</th>
              <td>Instagram 사용자명(username)</td>
            </tr>
            <tr>
              <th scope="row">팔로우 여부</th>
              <td>
                is_user_follow_business — 운영자 계정을 팔로우했는지 여부를 User Profile API로
                조회한 결과
              </td>
            </tr>
            <tr>
              <th scope="row">처리 결과</th>
              <td>팔로워·비팔로워·조회 실패 구분, 비팔로워 재안내 횟수</td>
            </tr>
          </tbody>
        </TableWrap>
        <p className={styles.note}>
          팔로우 여부는 자료 발송을 원활하게 하기 위한 선택적 확인입니다. 팔로우하지 않거나
          조회에 실패해도 약속한 자료는 항상 동일하게 발송하며, 버튼을 누르지 않으면 이 정보는
          조회되지 않습니다.
        </p>

        <h3 className={styles.h3}>다. 웹사이트 이용 시</h3>
        <ul className={styles.list}>
          <li>
            웹사이트는 회원가입, 로그인, 결제, 뉴스레터 기능이 없으며, 방문자가 이름·전화번호·
            이메일 등을 입력하는 개인정보 입력 폼을 운영하지 않습니다. 예약과 문의는 네이버
            예약과 전화로 연결됩니다.
          </li>
          <li>
            웹사이트 호스팅 사업자(Vercel)가 보안·장애 대응·통계를 위해 접속 로그(IP 주소, 접속
            시각, 브라우저·기기 정보, 요청 주소 등)를 자동으로 생성·보관할 수 있습니다.
          </li>
          <li>
            웹사이트는 광고·분석 쿠키를 사용하지 않으며, 화면 상태(선택한 탭)를 기억하기 위한
            세션 저장소(sessionStorage)만 사용합니다. 탭을 닫으면 삭제됩니다.
          </li>
          <li>
            운영자 전용 관리 화면(/admin)은 운영자 이메일로 발송되는 매직링크로만 로그인하며,
            방문자에게는 제공되지 않습니다.
          </li>
        </ul>

        <h3 className={styles.h3}>라. 수집하지 않는 정보</h3>
        <p className={styles.p}>
          운영자는 비밀번호, 주민등록번호, 생년월일, 전화번호, 이메일 주소, 주소, 결제 정보(카드·
          계좌), 연락처 목록, 정확한 위치 정보, 기기 식별자를 수집하지 않습니다. Instagram
          계정의 비밀번호나 로그인 정보를 요구하거나 저장하지 않습니다.
        </p>
      </Section>

      {/* ── 03 목적 ─────────────────────────────────────────── */}
      <Section id="purpose" no="03" title="개인정보의 처리 목적">
        <TableWrap>
          <thead>
            <tr>
              <th scope="col">목적</th>
              <th scope="col">내용</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">자동 답장(DM) 발송</th>
              <td>
                댓글의 키워드를 매칭해 약속한 자료(정리본 안내 등)를 비공개 답장(DM)으로 발송
              </td>
            </tr>
            <tr>
              <th scope="row">공개 대댓글</th>
              <td>운영자가 규칙에 설정한 경우에 한해 댓글에 공개 대댓글 1줄 게시</td>
            </tr>
            <tr>
              <th scope="row">중복 방지</th>
              <td>
                같은 게시물·같은 사용자에게 짧은 시간 안에 다시 발송하지 않도록 쿨다운 확인 및
                비팔로워 재안내 횟수 관리
              </td>
            </tr>
            <tr>
              <th scope="row">선택적 팔로우 확인</th>
              <td>
                이용자가 [팔로우 확인] 버튼을 누른 경우에만 팔로우 여부를 확인해 안내 문구 표시
              </td>
            </tr>
            <tr>
              <th scope="row">서비스 안정 · 보안</th>
              <td>오류 대응, 발송 실패 확인, 부정 이용 방지, 개인을 식별하지 않는 이용 통계</td>
            </tr>
          </tbody>
        </TableWrap>
        <p className={styles.p}>
          운영자는 개인정보를 광고·마케팅 목적으로 이용하지 않으며, 제3자에게 판매·대여·제공하지
          않습니다. 이용자의 개인정보를 분석해 개인의 권리·이익에 영향을 미치는 프로파일링이나
          자동화된 결정을 하지 않습니다.
        </p>
      </Section>

      {/* ── 04 법적 근거 ─────────────────────────────────────── */}
      <Section id="basis" no="04" title="처리의 법적 근거 및 동의">
        <ul className={styles.list}>
          <li>
            인스타 자동 DM 서비스는 이용자가 게시물에 키워드가 담긴 댓글을 남기는 요청을 계기로,
            그 댓글에 대한 비공개 답장을 보내기 위해 필요한 범위에서만 정보를 처리합니다.
          </li>
          <li>
            이용자가 키워드 댓글을 삭제하거나 더 이상 댓글을 달지 않으면 서비스 이용을 중단할 수
            있으며, 운영자는 삭제 요청을 받으면 7일 이내에 관련 기록을 삭제합니다.
          </li>
          <li>
            [팔로우 확인] 버튼과 관련된 정보는 이용자가 버튼을 누른 경우에만 처리합니다.
          </li>
          <li>
            법령에 따라 보존해야 하는 경우를 제외하고, 위 목적을 달성하는 데 필요한 최소한의
            기간 동안만 보관합니다.
          </li>
        </ul>
      </Section>

      {/* ── 05 보유 기간 ─────────────────────────────────────── */}
      <Section id="retention" no="05" title="보유 및 이용 기간">
        <TableWrap>
          <thead>
            <tr>
              <th scope="col">구분</th>
              <th scope="col">보관 기간</th>
              <th scope="col">비고</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">댓글 · DM 처리 기록</th>
              <td>마지막 처리일부터 최대 12개월</td>
              <td>삭제 요청 시 7일 이내 삭제</td>
            </tr>
            <tr>
              <th scope="row">키워드 · DM 규칙 설정</th>
              <td>개인정보 없음(키워드·문구만 저장)</td>
              <td>서비스 종료 시 삭제</td>
            </tr>
            <tr>
              <th scope="row">웹사이트 접속 로그</th>
              <td>호스팅 사업자(Vercel) 정책에 따름</td>
              <td>운영자가 직접 보관하지 않음</td>
            </tr>
          </tbody>
        </TableWrap>
        <ul className={styles.list}>
          <li>보관 기간이 지난 처리 기록은 운영자가 정기적으로 확인해 지체 없이 파기합니다.</li>
          <li>전자적 파일 형태로만 보관하며, 파기 시 복구할 수 없는 방법으로 삭제합니다.</li>
        </ul>
      </Section>

      {/* ── 06 제3자 제공 · 국외 이전 ─────────────────────────── */}
      <Section id="transfer" no="06" title="제3자 제공 · 처리 위탁 · 국외 이전">
        <h3 className={styles.h3}>가. 제3자 제공</h3>
        <p className={styles.p}>
          운영자는 이용자의 개인정보를 제3자에게 판매·대여하지 않으며, 광고 목적으로 제공하지
          않습니다. 다만 수사기관·법원 등이 법령에 따라 적법한 절차로 요구하는 경우에는 관련
          법령에 따라 제공할 수 있습니다.
        </p>

        <h3 className={styles.h3}>나. 처리 위탁 및 국외 이전</h3>
        <TableWrap>
          <thead>
            <tr>
              <th scope="col">수탁자</th>
              <th scope="col">국가 · 지역</th>
              <th scope="col">이전하는 정보</th>
              <th scope="col">이전 목적</th>
              <th scope="col">보관 기간</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={styles.cellStrong}>Meta Platforms, Inc. (Instagram)</td>
              <td>미국</td>
              <td>
                댓글 내용, 댓글 ID, 사용자 ID(IGSID), 사용자명, DM 발송 문구
              </td>
              <td>Instagram 댓글 이벤트 전달 및 DM·대댓글 발송</td>
              <td>Meta의 정책에 따름</td>
            </tr>
            <tr>
              <td className={styles.cellStrong}>Vercel Inc.</td>
              <td>미국(글로벌 엣지)</td>
              <td>
                웹사이트·API 요청 정보, 접속 로그(IP 주소, 기기·브라우저 정보, 접속 시각)
              </td>
              <td>웹사이트 및 서버(API) 호스팅</td>
              <td>Vercel의 정책에 따름</td>
            </tr>
            <tr>
              <td className={styles.cellStrong}>Supabase, Inc.</td>
              <td>아일랜드(eu-west-1 리전)</td>
              <td>제2조의 댓글·DM 처리 기록 및 팔로우 확인 기록</td>
              <td>데이터베이스 저장</td>
              <td>마지막 처리일부터 최대 12개월</td>
            </tr>
          </tbody>
        </TableWrap>
        <ul className={styles.list}>
          <li>
            <strong>이전 방법</strong>: 서비스 이용 시점에 암호화된 HTTPS(TLS) 통신으로 자동
            이전됩니다.
          </li>
          <li>
            <strong>이전 일시</strong>: 서비스 이용(댓글 수신·DM 발송·로그 저장) 시마다 즉시
            이전됩니다.
          </li>
          <li>
            <strong>국외 이전 거부</strong>: 이용자는 「개인정보 보호법」 제28조의8에 따라 국외
            이전을 거부할 수 있습니다. 거부를 원하면 키워드 댓글을 달지 않거나 댓글을 삭제하고,{' '}
            {BUSINESS.email}로 요청해 주세요. 다만 인스타 자동 DM 서비스는 Meta·클라우드 서비스
            없이 제공될 수 없으므로, 국외 이전을 거부하는 경우 해당 서비스 이용이 제한됩니다.
          </li>
        </ul>

        <h3 className={styles.h3}>다. Meta 플랫폼 약관 준수</h3>
        <p className={styles.p}>
          운영자는 Meta Platform Terms, Meta Developer Policies 및 Instagram Platform
          Policy를 준수합니다. Meta로부터 받은 데이터는 본 방침에 명시한 목적 외에 사용하거나
          전송하지 않으며, Meta의 요청이나 법령에 따라 필요한 경우 데이터를 삭제합니다.
        </p>
      </Section>

      {/* ── 07 파기 ─────────────────────────────────────────── */}
      <Section id="destruction" no="07" title="개인정보의 파기 절차 및 방법">
        <ol className={styles.numList}>
          <li>보유 기간이 지나거나 처리 목적이 달성되면 지체 없이 해당 개인정보를 파기합니다.</li>
          <li>
            파기 방법: 전자적 파일은 데이터베이스에서 해당 기록을 삭제하여 복구할 수 없도록
            합니다. 종이 문서는 보관하지 않습니다.
          </li>
          <li>
            이미 발송된 DM과 댓글은 Instagram 서비스 안에 남아 있으며, 운영자가 이용자의
            Instagram 메시지함·계정에서 직접 삭제할 수는 없습니다. 해당 DM·댓글은 이용자가
            Instagram 앱에서 직접 삭제할 수 있으며, Meta가 보관하는 정보에는 Meta의 정책이
            적용됩니다.
          </li>
        </ol>
      </Section>

      {/* ── 08 안전성 ───────────────────────────────────────── */}
      <Section id="security" no="08" title="개인정보의 안전성 확보 조치">
        <ul className={styles.list}>
          <li>
            <strong>접근 제한</strong>: 데이터베이스(Supabase)는 서버 전용 키(service_role)로만
            접근할 수 있고, 공개 키(anon)로는 접근할 수 없도록 행 수준 보안(RLS)이 적용되어
            있습니다.
          </li>
          <li>
            <strong>관리자 보호</strong>: 관리자 대시보드와 관리 API는 별도의 관리자 키로
            보호되며, 운영자(1인)만 사용합니다.
          </li>
          <li>
            <strong>암호화</strong>: 모든 통신은 HTTPS(TLS)로 암호화되어 전송됩니다.
          </li>
          <li>
            <strong>최소 수집</strong>: 서비스 제공에 필요한 최소한의 정보만 수집·보관합니다.
          </li>
          <li>
            <strong>자격 증명 보호</strong>: Instagram 액세스 토큰, 관리자 키, 데이터베이스 키는
            서버 환경변수에만 보관하며 외부에 공개하지 않습니다. 이용자의 비밀번호는 저장하지
            않습니다.
          </li>
        </ul>
      </Section>

      {/* ── 09 권리 ─────────────────────────────────────────── */}
      <Section id="rights" no="09" title="이용자의 권리와 행사 방법">
        <ol className={styles.numList}>
          <li>
            이용자는 언제든지 자신의 개인정보에 대해 열람, 정정, 삭제, 처리 정지, 동의 철회를
            요청할 수 있습니다.
          </li>
          <li>
            요청 방법: 이메일({BUSINESS.email}) 또는 Instagram {BUSINESS.instagramHandle}로 DM을
            보내 주세요. 요청에 사용한 Instagram 사용자명 또는 댓글 링크·작성 시점을 알려
            주시면 해당 계정의 기록을 확인해 처리합니다. 주민등록번호나 신분증 사본은 요청하지
            않습니다.
          </li>
          <li>
            처리 기한: 열람·정정·처리 정지 요청은 접수 후 10일 이내에 처리 결과를 회신하며, 삭제
            요청은 접수 후 7일 이내에 완료합니다.
          </li>
          <li>
            대리인을 통한 요청도 할 수 있으며, 이 경우 위임 사실을 확인할 수 있는 서류를 요청할
            수 있습니다.
          </li>
          <li>
            권리 침해에 대한 구제 방법
            <ul className={styles.list}>
              <li>개인정보 분쟁조정위원회: 1833-6972 (www.kopico.go.kr)</li>
              <li>개인정보 침해신고센터: 국번 없이 118 (privacy.kisa.or.kr)</li>
              <li>대검찰청: 국번 없이 1301 (www.spo.go.kr)</li>
              <li>경찰청: 국번 없이 182 (ecrm.cyber.go.kr)</li>
            </ul>
          </li>
        </ol>
      </Section>

      {/* ── 10 자동화된 결정 ─────────────────────────────────── */}
      <Section id="automated" no="10" title="자동화된 결정에 관한 사항">
        <p className={styles.p}>
          운영자의 키워드 매칭은 운영자가 미리 정한 문구와 댓글 텍스트를 단순 비교하는
          방식이며, 개인의 권리·의무에 중대한 영향을 미치는 자동화된 결정(「개인정보 보호법」
          제37조의2)에 해당하지 않습니다. 자동 발송 결과에 이의가 있는 경우 위 연락처로 문의해
          주세요.
        </p>
      </Section>

      {/* ── 11 쿠키 ─────────────────────────────────────────── */}
      <Section id="cookies" no="11" title="쿠키 등 자동 수집 장치">
        <ul className={styles.list}>
          <li>웹사이트는 광고·분석 목적의 쿠키, 웹 비콘, 광고 픽셀을 사용하지 않습니다.</li>
          <li>
            웹사이트는 화면 상태를 기억하기 위한 세션 저장소(sessionStorage)만 사용하며, 이는
            탭을 닫으면 삭제되고 개인을 식별하는 데 사용되지 않습니다.
          </li>
          <li>
            Instagram 앱 내에서 Meta가 사용하는 쿠키 및 자동 수집 장치는 Meta의 개인정보
            처리방침을 따릅니다.
          </li>
        </ul>
      </Section>

      {/* ── 12 아동 ─────────────────────────────────────────── */}
      <Section id="children" no="12" title="아동의 개인정보">
        <p className={styles.p}>
          본 서비스는 만 14세 미만 아동을 대상으로 하지 않습니다. 아동이 키워드 댓글을 남긴
          사실을 알게 되거나 보호자가 삭제를 요청하는 경우, 운영자는 지체 없이 해당 기록을
          삭제합니다.
        </p>
      </Section>

      {/* ── 13 보호책임자 ────────────────────────────────────── */}
      <Section id="officer" no="13" title="개인정보 보호책임자">
        <TableWrap compact>
          <tbody>
            <tr>
              <th scope="row">성명</th>
              <td>
                {BUSINESS.representative} ({BUSINESS.nameKo} 대표)
              </td>
            </tr>
            <tr>
              <th scope="row">이메일</th>
              <td>{BUSINESS.email}</td>
            </tr>
            <tr>
              <th scope="row">전화</th>
              <td>
                {BUSINESS.phone} ({BUSINESS.hoursKo})
              </td>
            </tr>
            <tr>
              <th scope="row">Instagram</th>
              <td>{BUSINESS.instagramHandle} (DM 가능)</td>
            </tr>
          </tbody>
        </TableWrap>
        <p className={styles.p}>
          개인정보 처리에 관한 문의·불만·삭제 요청은 이메일 또는 Instagram DM으로 접수해 주시면
          가장 빠르게 처리합니다.
        </p>
      </Section>

      {/* ── 14 변경 ─────────────────────────────────────────── */}
      <Section id="changes" no="14" title="방침의 변경">
        <ul className={styles.list}>
          <li>본 방침은 {BUSINESS.effectiveDateKo}부터 시행합니다.</li>
          <li>
            내용이 변경되는 경우 이 페이지에 변경 사항과 시행일을 공개하며, 이용자의 권리에
            중대한 변경이 있는 경우 시행일로부터 최소 30일 전에, 그 밖의 변경은 최소 7일 전에
            안내합니다.
          </li>
        </ul>
      </Section>

      {/* ── 15 데이터 삭제 안내 ──────────────────────────────── */}
      <Section no="15" title="데이터 삭제 안내">
        <div id="data-deletion" className={styles.deletionBox}>
          <p className={styles.deletionLead}>
            댓글 자동 응답 과정에서 처리된 정보의 삭제를 원하시면 아래 방법으로 요청해 주세요.{' '}
            <strong>별도의 로그인 없이</strong> 누구나 요청할 수 있습니다.
          </p>
          <ol className={styles.inlineSteps}>
            <li>
              <strong>요청 보내기</strong> — 이메일 {BUSINESS.email}(제목 예: “데이터 삭제 요청”)
              또는 Instagram {BUSINESS.instagramHandle} DM으로 요청합니다.
            </li>
            <li>
              <strong>본인 확인</strong> — 요청에 사용한 Instagram 사용자명, 댓글 링크(또는 댓글
              내용·작성 시점)를 함께 알려 주세요. 주민등록번호·신분증 사본은 요청하지 않습니다.
            </li>
            <li>
              <strong>7일 이내 삭제 · 회신</strong> — 본인 확인 후 7일 이내에 댓글 내용·사용자
              ID·사용자명·처리 기록을 삭제하고 결과를 회신합니다.
            </li>
          </ol>
          <div className={styles.btnRow}>
            <a className={`${styles.btn} ${styles.btnPrimary}`} href={mailtoHref}>
              이메일로 삭제 요청
            </a>
            <a
              className={`${styles.btn} ${styles.btnGhost}`}
              href={BUSINESS.instagramDmUrl}
              target="_blank"
              rel="noreferrer"
            >
              Instagram DM 보내기
            </a>
            <Link className={`${styles.btn} ${styles.btnGhost}`} href="/data-deletion">
              전체 안내 보기
            </Link>
          </div>
          <p className={styles.note}>
            이미 발송된 Instagram DM과 본인이 작성한 댓글은 Instagram 앱에서 직접 삭제할 수
            있으며, Meta가 보관하는 정보에는 Meta의 정책이 적용됩니다. 전용 안내 페이지:{' '}
            {BUSINESS.dataDeletionUrl}
          </p>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════
          ENGLISH VERSION
      ══════════════════════════════════════════════════════ */}
      <hr className={styles.divider} />

      <div id="english" className={styles.en} lang="en">
        <p className={styles.enBanner}>English Version</p>

        <h2 className={styles.h1} style={{ marginTop: 16 }}>
          Privacy Policy
        </h2>
        <p className={styles.lead}>
          MAISON D&apos;ART ({BUSINESS.nameKo}, Republic of Korea) operates the Instagram account{' '}
          {BUSINESS.instagramHandle} with its automated keyword-reply DM service and the website
          maisondeartcafe.vercel.app. This Privacy Policy explains what information we process,
          how we use it, and how you can have it deleted.
        </p>
        <div className={styles.metaRow}>
          <span>Effective date: {BUSINESS.effectiveDateEn}</span>
          <span className={styles.metaDot} aria-hidden="true" />
          <span>Version {BUSINESS.version}</span>
          <span className={styles.metaDot} aria-hidden="true" />
          <span>Controller: {BUSINESS.nameKo} (MAISON D&apos;ART)</span>
        </div>

        <div className={styles.summary}>
          <p className={styles.summaryTitle}>At a glance</p>
          <ul className={styles.summaryList}>
            <li>
              When you comment a configured keyword on an {BUSINESS.instagramHandle} post, we
              process only the minimum information needed to send you the requested resource as a
              private reply (DM): your Instagram-scoped user ID, username, comment text, comment
              ID, media ID and delivery logs.
            </li>
            <li>We never sell your data, share it for advertising, or use it for profiling.</li>
            <li>
              We check your follow status only if you tap the [Follow check] button in our DM.
              You always receive the resource whether or not you follow us.
            </li>
            <li>
              To delete your data, email {BUSINESS.email} or DM {BUSINESS.instagramHandle}. We
              delete it within 7 days of verifying your request.
            </li>
          </ul>
        </div>

        <section className={styles.section}>
          <h2 className={styles.h2}>1. Scope and Controller</h2>
          <p className={styles.p}>
            This policy applies to (a) the automated keyword-reply / DM service of the Instagram
            account {BUSINESS.instagramHandle} (the “Service”) and (b) the website
            maisondeartcafe.vercel.app (the “Website”).
          </p>
          <TableWrap compact>
            <tbody>
              <tr>
                <th scope="row">Legal name</th>
                <td>{BUSINESS.nameKo} (brand: {BUSINESS.brandKo} / MAISON D&apos;ART)</td>
              </tr>
              <tr>
                <th scope="row">Representative</th>
                <td>
                  {BUSINESS.representativeEn} ({BUSINESS.representative})
                </td>
              </tr>
              <tr>
                <th scope="row">Business Registration No.</th>
                <td>{BUSINESS.registrationNumber}</td>
              </tr>
              <tr>
                <th scope="row">Address</th>
                <td>{BUSINESS.addressEn}</td>
              </tr>
              <tr>
                <th scope="row">Phone</th>
                <td>{BUSINESS.phone}</td>
              </tr>
              <tr>
                <th scope="row">Email</th>
                <td>{BUSINESS.email}</td>
              </tr>
              <tr>
                <th scope="row">Instagram</th>
                <td>{BUSINESS.instagramHandle}</td>
              </tr>
            </tbody>
          </TableWrap>
          <p className={styles.p}>
            Instagram and Meta Platforms, Inc. (“Meta”) are independent service providers, not
            part of our business. Information that Meta processes within the Instagram app is
            also subject to Meta&apos;s Privacy Policy. When you follow a link from the Website
            to an external service such as Naver Booking, that service&apos;s privacy policy
            applies.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>2. Information We Process</h2>
          <p className={styles.p}>
            We receive the information below from Meta&apos;s Instagram API (real-time webhooks
            and a once-daily backup poll).
          </p>
          <p className={styles.p}>
            <strong>(a) For automated comment replies</strong>
          </p>
          <TableWrap>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Details</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Instagram-scoped user ID (IGSID)</th>
                <td>An anonymous, app-and-account-specific identifier of the commenter</td>
                <td>Meta webhook / API</td>
              </tr>
              <tr>
                <th scope="row">Instagram username</th>
                <td>The commenter&apos;s public username</td>
                <td>Meta webhook / API</td>
              </tr>
              <tr>
                <th scope="row">Comment ID</th>
                <td>Identifier of the comment, used to prevent duplicate sends</td>
                <td>Meta webhook / API</td>
              </tr>
              <tr>
                <th scope="row">Comment text</th>
                <td>Text of the comment, used for keyword matching</td>
                <td>Meta webhook / API</td>
              </tr>
              <tr>
                <th scope="row">Media ID</th>
                <td>Identifier of the post the comment was left on</td>
                <td>Meta webhook / API</td>
              </tr>
              <tr>
                <th scope="row">Processing logs</th>
                <td>
                  Matched rule, status (sent / follow reminder / skipped duplicate / no keyword
                  match / failed), error message, timestamp, dry-run flag, Meta API response
                  details (message ID, recipient ID), and message preview in dry-run mode
                </td>
                <td>Generated by our server</td>
              </tr>
            </tbody>
          </TableWrap>
          <p className={styles.note}>
            Comments without a configured keyword are also logged with the status “no keyword
            match” after matching.
          </p>

          <p className={styles.p}>
            <strong>(b) Only if you tap the [Follow check] button</strong>
          </p>
          <p className={styles.p}>
            For rules where the optional two-step flow is enabled, the first DM shows a [Follow
            check] button. Only when you tap it do we process: your Instagram-scoped user ID,
            the message ID, the button title, your Instagram username, the result of
            is_user_follow_business (whether you follow our account) retrieved via the Instagram
            User Profile API, and the outcome (follower / not follower / lookup failed) with the
            number of follow reminders.
          </p>
          <p className={styles.note}>
            Follow status is an optional check to deliver the material smoothly. If you do not
            follow us or the lookup fails, you still receive the promised material. If you do
            not tap the button, this information is never requested.
          </p>

          <p className={styles.p}>
            <strong>(c) When you use the Website</strong>
          </p>
          <ul className={styles.list}>
            <li>
              The Website has no sign-up, login, payment or newsletter features and no
              visitor-facing form that asks for your name, phone number or email. Bookings and
              inquiries link to Naver Booking and phone.
            </li>
            <li>
              Our hosting provider (Vercel) may automatically create and retain access logs (IP
              address, access time, browser/device information, requested URL) for security,
              diagnostics and aggregate statistics.
            </li>
            <li>
              The Website uses no advertising or analytics cookies; it only uses sessionStorage
              to remember the selected tab, which is cleared when you close the tab.
            </li>
            <li>
              The operator-only admin page (/admin) is accessible only through a magic link sent
              to the operator&apos;s email and is not available to visitors.
            </li>
          </ul>

          <p className={styles.p}>
            <strong>(d) What we do not collect</strong>
          </p>
          <p className={styles.p}>
            Passwords, national ID numbers, date of birth, phone numbers, email addresses,
            postal addresses, payment details (cards/accounts), contact lists, precise location
            and device identifiers. We never ask for or store your Instagram password or login
            credentials.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>3. Purposes of Processing</h2>
          <ul className={styles.list}>
            <li>
              Sending the promised resource (e.g., a summary guide) as an Instagram private reply
              (DM) when a comment matches a configured keyword.
            </li>
            <li>
              Posting one public reply comment, only where the operator has enabled it in the
              rule settings.
            </li>
            <li>
              Preventing duplicate messages (cooldown for the same post and user) and limiting
              follow-reminder messages.
            </li>
            <li>
              Checking follow status only when the user taps the [Follow check] button, to show
              the appropriate notice.
            </li>
            <li>Service reliability, error handling, security and non-identifying usage statistics.</li>
          </ul>
          <p className={styles.p}>
            We do not use personal data for advertising or marketing, do not sell, rent or
            provide it to third parties, and do not perform profiling or automated
            decision-making that significantly affects your rights.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>4. Legal Basis and Consent</h2>
          <ul className={styles.list}>
            <li>
              We process information only to the extent necessary to send a private reply to a
              comment you left with a keyword, which is your request for the resource.
            </li>
            <li>
              You may stop the Service at any time by deleting your keyword comment or not
              commenting. If you request deletion, we delete the related records within 7 days.
            </li>
            <li>
              Data related to the [Follow check] button is processed only when you tap the
              button.
            </li>
            <li>
              We retain information only for the minimum period necessary for the purposes above,
              unless a longer period is required by law.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>5. Retention</h2>
          <TableWrap>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Retention period</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Comment / DM processing logs</th>
                <td>Up to 12 months from the last processing</td>
                <td>Deleted within 7 days upon request</td>
              </tr>
              <tr>
                <th scope="row">Keyword / DM rule settings</th>
                <td>No personal data (keywords and message text only)</td>
                <td>Deleted when the Service ends</td>
              </tr>
              <tr>
                <th scope="row">Website access logs</th>
                <td>Per the hosting provider&apos;s (Vercel) policy</td>
                <td>Not retained by the operator</td>
              </tr>
            </tbody>
          </TableWrap>
          <p className={styles.p}>
            Expired logs are checked periodically and destroyed without delay. Records exist
            only in electronic form and are deleted irreversibly.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>
            6. Third-Party Provision, Processors and International Transfers
          </h2>
          <p className={styles.p}>
            We do not sell, rent or share personal data for advertising. We may disclose data
            only where required by law through lawful process.
          </p>
          <TableWrap>
            <thead>
              <tr>
                <th scope="col">Recipient</th>
                <th scope="col">Country / Region</th>
                <th scope="col">Data transferred</th>
                <th scope="col">Purpose</th>
                <th scope="col">Retention</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={styles.cellStrong}>Meta Platforms, Inc. (Instagram)</td>
                <td>United States</td>
                <td>
                  Comment text, comment ID, IGSID, username, DM message content
                </td>
                <td>Delivering Instagram comment events and sending DMs/replies</td>
                <td>Per Meta&apos;s policies</td>
              </tr>
              <tr>
                <td className={styles.cellStrong}>Vercel Inc.</td>
                <td>United States (global edge)</td>
                <td>
                  Website/API request data and access logs (IP address, device/browser info,
                  access time)
                </td>
                <td>Website and API hosting</td>
                <td>Per Vercel&apos;s policies</td>
              </tr>
              <tr>
                <td className={styles.cellStrong}>Supabase, Inc.</td>
                <td>Ireland (eu-west-1 region)</td>
                <td>
                  Comment/DM processing logs and follow-check records described in Section 2
                </td>
                <td>Database storage</td>
                <td>Up to 12 months from the last processing</td>
              </tr>
            </tbody>
          </TableWrap>
          <ul className={styles.list}>
            <li>
              <strong>Method</strong>: transferred automatically over encrypted HTTPS (TLS) when
              the Service is used.
            </li>
            <li>
              <strong>Timing</strong>: at each interaction (receiving a comment, sending a DM,
              storing a log).
            </li>
            <li>
              <strong>Refusal</strong>: under Article 28-8 of the Korean Personal Information
              Protection Act, you may refuse cross-border transfer by not commenting a keyword,
              deleting your comment, or emailing {BUSINESS.email}. However, the Service cannot
              operate without Meta and cloud services, so refusal means we cannot provide the
              Service to you.
            </li>
          </ul>
          <p className={styles.p}>
            <strong>Meta Platform Terms.</strong> We comply with the Meta Platform Terms, Meta
            Developer Policies and Instagram Platform Policy. Data received from Meta is used
            only for the purposes described in this policy and is not transferred elsewhere. We
            delete data when requested by Meta or required by law.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>7. Deletion Procedure</h2>
          <ol className={styles.numList}>
            <li>
              When the retention period expires or the purpose is fulfilled, we delete the
              personal data without delay.
            </li>
            <li>
              Electronic files are deleted from the database so that they cannot be recovered.
              No paper records are kept.
            </li>
            <li>
              DMs already sent and comments already posted remain inside Instagram. We cannot
              delete them from your Instagram inbox or account; you can delete them yourself in
              the Instagram app. Information that Meta itself retains is governed by Meta&apos;s
              policies.
            </li>
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>8. Security Measures</h2>
          <ul className={styles.list}>
            <li>
              <strong>Access control</strong>: the database (Supabase) is reachable only with a
              server-side service key; public (anon) access is blocked by Row Level Security
              (RLS).
            </li>
            <li>
              <strong>Admin protection</strong>: the admin dashboard and admin API are protected
              by a separate admin key used only by the operator (one person).
            </li>
            <li>
              <strong>Encryption</strong>: all communication is encrypted with HTTPS (TLS).
            </li>
            <li>
              <strong>Minimization</strong>: we collect and retain only the minimum information
              needed to provide the Service.
            </li>
            <li>
              <strong>Credentials</strong>: Instagram access tokens, admin keys and database
              keys are kept only in server environment variables and are never exposed. We do
              not store user passwords.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>9. Your Rights</h2>
          <ol className={styles.numList}>
            <li>
              You may request access to, correction of, deletion of, restriction of processing
              of, or withdrawal of consent for your personal data at any time.
            </li>
            <li>
              How to request: email {BUSINESS.email} or DM {BUSINESS.instagramHandle}. Please
              include the Instagram username you used and the comment link or approximate date
              so that we can locate the record. We never ask for a national ID number or a copy
              of an ID document.
            </li>
            <li>
              Timing: we respond to access, correction and restriction requests within 10 days,
              and complete deletion within 7 days.
            </li>
            <li>
              Requests may also be made through an authorized representative; we may ask for
              evidence of authorization.
            </li>
            <li>
              Remedies for infringement (within Korea): Personal Information Dispute Mediation
              Committee 1833-6972 (www.kopico.go.kr); Privacy Infringement Report Center 118
              (privacy.kisa.or.kr); Supreme Prosecutors&apos; Office 1301 (www.spo.go.kr); Korean
              National Police Agency 182 (ecrm.cyber.go.kr).
            </li>
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>10. Automated Decision-Making</h2>
          <p className={styles.p}>
            Keyword matching is a simple comparison of comment text against operator-defined
            keywords. It is not automated decision-making with significant effects on your
            rights or obligations under Article 37-2 of the Korean Personal Information
            Protection Act. If you disagree with an automated response, contact us.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>11. Cookies and Similar Technologies</h2>
          <ul className={styles.list}>
            <li>
              The Website uses no advertising or analytics cookies, web beacons or advertising
              pixels.
            </li>
            <li>
              Only sessionStorage is used to remember the selected tab; it is cleared when the
              tab is closed and is not used to identify you.
            </li>
            <li>Cookies used by Meta inside the Instagram app are governed by Meta&apos;s policy.</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>12. Children&apos;s Privacy</h2>
          <p className={styles.p}>
            The Service is not directed to children under 14. If we learn that a child has left
            a keyword comment, or a parent or guardian requests deletion, we delete the record
            without delay.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>13. Privacy Officer</h2>
          <TableWrap compact>
            <tbody>
              <tr>
                <th scope="row">Name</th>
                <td>
                  {BUSINESS.representativeEn} ({BUSINESS.representative}), Representative
                </td>
              </tr>
              <tr>
                <th scope="row">Email</th>
                <td>{BUSINESS.email}</td>
              </tr>
              <tr>
                <th scope="row">Phone</th>
                <td>
                  {BUSINESS.phone} ({BUSINESS.hoursEn})
                </td>
              </tr>
              <tr>
                <th scope="row">Instagram</th>
                <td>{BUSINESS.instagramHandle} (DM available)</td>
              </tr>
            </tbody>
          </TableWrap>
          <p className={styles.p}>
            For questions, complaints or deletion requests, email or Instagram DM is the fastest
            way to reach us.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>14. Changes to This Policy</h2>
          <ul className={styles.list}>
            <li>This policy is effective from {BUSINESS.effectiveDateEn}.</li>
            <li>
              Changes will be posted on this page with their effective date. Material changes
              affecting your rights will be announced at least 30 days in advance; other changes
              at least 7 days in advance.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>15. Data Deletion</h2>
          <p className={styles.p}>
            Dedicated page: {BUSINESS.dataDeletionUrl}
          </p>
          <ol className={styles.inlineSteps}>
            <li>
              <strong>Send a request</strong> — email {BUSINESS.email} (subject e.g. “Data
              Deletion Request”) or DM {BUSINESS.instagramHandle}.
            </li>
            <li>
              <strong>Verification</strong> — include your Instagram username and the comment
              link (or the comment text and approximate date). We never ask for a national ID
              or ID copy.
            </li>
            <li>
              <strong>Deletion within 7 days</strong> — after verification we delete the comment
              text, user ID, username and processing logs within 7 days and confirm by reply.
            </li>
          </ol>
          <p className={styles.note}>
            DMs already sent and your own comments can be deleted directly in the Instagram
            app; information retained by Meta is governed by Meta&apos;s policies.
          </p>
        </section>

        <p className={styles.note}>
          Controller: {BUSINESS.nameKo} (MAISON D&apos;ART) · Representative: {BUSINESS.representativeEn}{' '}
          · Business Registration No. {BUSINESS.registrationNumber} · {BUSINESS.addressEn} · Phone{' '}
          {BUSINESS.phone} · Email {BUSINESS.email}
        </p>
      </div>
    </LegalShell>
  );
}
