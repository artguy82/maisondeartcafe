import type { Metadata } from 'next';
import Link from 'next/link';
import { BUSINESS } from '@/components/legal/business';
import { LegalShell, Section, TableWrap } from '@/components/legal/LegalShell';
import styles from '@/components/legal/legal.module.css';

export const metadata: Metadata = {
  title: '데이터 삭제 안내',
  description:
    "메종디아트(MAISON D'ART) 인스타그램 자동 DM 서비스(@maisondeart_ai)가 처리하는 개인정보의 삭제 방법을 안내합니다. 이메일 또는 Instagram DM으로 요청하시면 7일 이내에 삭제합니다. (한국어 · English)",
  alternates: {
    canonical: BUSINESS.dataDeletionUrl,
  },
  openGraph: {
    title: "데이터 삭제 안내 · 메종디아트카페 (MAISON D'ART)",
    description:
      "인스타그램 자동 DM 서비스가 보관하는 정보의 삭제 요청 방법을 안내합니다.",
    url: BUSINESS.dataDeletionUrl,
    type: 'website',
    locale: 'ko_KR',
  },
};

const mailtoHref = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(
  '[데이터 삭제 요청] 메종디아트 인스타 자동 DM',
)}&body=${encodeURIComponent(
  '- Instagram 사용자명: @\n- 댓글 링크(또는 댓글 내용·작성 시점):\n- 삭제 범위: 이 계정의 모든 기록\n\n위 기록의 삭제를 요청합니다.',
)}`;

const REQUEST_TEMPLATE = `제목: [데이터 삭제 요청] 메종디아트 인스타 자동 DM

- Instagram 사용자명: @
- 댓글 링크(또는 댓글 내용·작성 시점):
- 삭제 범위: (예: 이 계정의 모든 기록 / 이 댓글만)

위 기록의 삭제를 요청합니다.`;

export default function DataDeletionPage() {
  return (
    <LegalShell current="data-deletion">
      <header className={styles.docHead}>
        <p className={styles.eyebrow}>Data Deletion · Legal</p>
        <h1 className={styles.h1}>데이터 삭제 안내</h1>
        <p className={styles.lead}>
          메종디아트(MAISON D&apos;ART)의 Instagram 자동 DM 서비스({BUSINESS.instagramHandle})가
          처리하는 개인정보를 삭제하는 방법을 안내합니다. 이 페이지는 Meta 개발자 앱{' '}
          <strong>{BUSINESS.metaAppName}</strong>의 사용자 데이터 삭제 안내 페이지이며,{' '}
          <strong>별도의 로그인 없이</strong> 누구나 이용할 수 있습니다.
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

      {/* ── 삭제 요청 3단계 ───────────────────────────────────── */}
      <ol className={styles.steps}>
        <li className={styles.step}>
          <p className={styles.stepTitle}>요청 보내기</p>
          <p className={styles.stepBody}>
            이메일 {BUSINESS.email} 또는 Instagram {BUSINESS.instagramHandle} DM으로 “데이터 삭제
            요청”을 보내 주세요.
          </p>
        </li>
        <li className={styles.step}>
          <p className={styles.stepTitle}>본인 확인</p>
          <p className={styles.stepBody}>
            요청에 사용한 Instagram 사용자명과 댓글 링크(또는 댓글 내용·작성 시점)를 확인합니다.
            신분증·주민등록번호는 요청하지 않습니다.
          </p>
        </li>
        <li className={styles.step}>
          <p className={styles.stepTitle}>7일 이내 삭제 · 회신</p>
          <p className={styles.stepBody}>
            댓글 내용·사용자 ID·사용자명·처리 기록을 데이터베이스에서 삭제하고, 결과를 요청하신
            경로로 회신합니다.
          </p>
        </li>
      </ol>

      {/* ── 01 요청 방법 ─────────────────────────────────────── */}
      <Section id="how" no="01" title="삭제 요청 방법">
        <p className={styles.p}>
          아래 두 가지 방법 중 편한 방법으로 요청해 주세요. 어떤 경로로 요청하셔도 동일하게
          처리합니다.
        </p>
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
        </div>
        <p className={styles.note}>
          이메일 버튼을 누르면 제목과 본문이 미리 채워집니다. DM으로 요청하실 때는 아래 요청
          문구를 복사해 보내 주세요. 이메일: {BUSINESS.email} · Instagram:{' '}
          {BUSINESS.instagramHandle}
        </p>

        <h3 className={styles.h3}>요청 문구 (복사해서 보내세요)</h3>
        <pre className={styles.template}>{REQUEST_TEMPLATE}</pre>

        <h3 className={styles.h3}>알려 주시면 좋은 내용</h3>
        <ul className={styles.list}>
          <li>
            <strong>Instagram 사용자명</strong> — 요청에 사용한 계정의 사용자명(@)을 알려 주세요.
          </li>
          <li>
            <strong>댓글 링크 또는 댓글 내용·작성 시점</strong> — 특정 댓글만 삭제하길 원하는
            경우 알려 주세요. 계정의 모든 기록 삭제를 원하시면 “이 계정의 모든 기록”이라고
            적어 주세요.
          </li>
          <li>
            삭제 완료 결과를 받으실 이메일 주소(이메일로 요청하신 경우 자동으로 사용됩니다).
          </li>
        </ul>
      </Section>

      {/* ── 02 삭제되는 정보 ─────────────────────────────────── */}
      <Section id="what" no="02" title="삭제되는 정보와 삭제되지 않는 정보">
        <TableWrap>
          <thead>
            <tr>
              <th scope="col">구분</th>
              <th scope="col">내용</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">삭제되는 정보 (7일 이내)</th>
              <td>
                운영자 데이터베이스에 저장된 해당 계정의 기록 전체 — 댓글 내용, 댓글 ID,
                Instagram 사용자 ID(IGSID), Instagram 사용자명, 게시물 ID, 팔로우 확인
                결과(팔로우 여부·재안내 횟수), 발송·처리 기록(상태·오류 메시지·처리 시각·Meta API
                응답 정보). 복구할 수 없는 방법으로 삭제합니다.
              </td>
            </tr>
            <tr>
              <th scope="row">운영자가 삭제할 수 없는 정보</th>
              <td>
                ① 이미 발송된 Instagram DM — Instagram 메시지함에서 대화를 삭제할 수 있습니다.
                ② 이용자가 작성한 댓글 — Instagram에서 직접 삭제할 수 있습니다. ③ Meta가 자체
                보관하는 정보 — Meta의 개인정보 처리방침이 적용됩니다.
              </td>
            </tr>
          </tbody>
        </TableWrap>
        <p className={styles.note}>
          운영자는 Instagram 계정의 비밀번호나 로그인 정보를 가지고 있지 않으며, 이용자의
          계정에 접속해 대신 삭제하는 일은 하지 않습니다.
        </p>
      </Section>

      {/* ── 03 직접 삭제 ─────────────────────────────────────── */}
      <Section id="self" no="03" title="직접 삭제할 수 있는 것">
        <ul className={styles.list}>
          <li>
            <strong>내 댓글 삭제</strong> — Instagram 앱에서 해당 게시물의 내 댓글을 길게 눌러
            삭제할 수 있습니다. 댓글을 지우면 이후 자동 응답의 계기가 사라집니다.
          </li>
          <li>
            <strong>받은 DM 삭제</strong> — Instagram 메시지함에서 @{BUSINESS.instagramHandle.replace('@', '')}
            와의 대화를 길게 눌러 삭제(대화 나가기·삭제)할 수 있습니다.
          </li>
          <li>
            <strong>버튼 다시 누르지 않기</strong> — [팔로우 확인] 버튼을 누르지 않으면 팔로우
            여부는 조회되지 않습니다.
          </li>
        </ul>
        <p className={styles.p}>
          위 방법과 별개로, 운영자 데이터베이스에 이미 저장된 기록은 위 01의 방법으로 삭제를
          요청해 주셔야 삭제됩니다.
        </p>
      </Section>

      {/* ── 04 처리 기한 ─────────────────────────────────────── */}
      <Section id="timeline" no="04" title="처리 기한 및 결과 안내">
        <ol className={styles.numList}>
          <li>요청 접수 후 본인 확인이 되면 7일 이내에 삭제를 완료합니다.</li>
          <li>
            삭제가 완료되면 요청하신 이메일 또는 Instagram DM으로 결과를 회신합니다. 요청하신
            사용자명과 댓글 정보가 일치하지 않아 확인이 필요한 경우, 추가로 확인할 내용을
            안내합니다.
          </li>
          <li>
            법령에 따라 일정 기간 보존해야 하는 정보가 있는 경우에는 그 사실과 사유를 안내합니다.
            (현재 운영자는 댓글·DM 처리 기록 외에 이용자 개인정보를 보관하지 않습니다.)
          </li>
        </ol>
      </Section>

      {/* ── 05 문의 ─────────────────────────────────────────── */}
      <Section id="contact" no="05" title="문의 · 개인정보 보호책임자">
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
          전체 개인정보 처리방침은{' '}
          <Link href="/privacy">개인정보 처리방침 페이지</Link>에서 확인할 수 있습니다.
        </p>
      </Section>

      {/* ══════════════════════════════════════════════════════
          ENGLISH VERSION
      ══════════════════════════════════════════════════════ */}
      <hr className={styles.divider} />

      <div id="english" className={styles.en} lang="en">
        <p className={styles.enBanner}>English Version</p>

        <h2 className={styles.h1} style={{ marginTop: 16 }}>
          Data Deletion Instructions
        </h2>
        <p className={styles.lead}>
          This page explains how to delete the personal data processed by the automated Instagram
          DM service of MAISON D&apos;ART ({BUSINESS.nameKo}), Instagram account{' '}
          {BUSINESS.instagramHandle}. It is the User Data Deletion Instructions page for the Meta
          developer app <strong>{BUSINESS.metaAppName}</strong>. No login is required.
        </p>
        <div className={styles.metaRow}>
          <span>Effective date: {BUSINESS.effectiveDateEn}</span>
          <span className={styles.metaDot} aria-hidden="true" />
          <span>Version {BUSINESS.version}</span>
          <span className={styles.metaDot} aria-hidden="true" />
          <span>Controller: {BUSINESS.nameKo} (MAISON D&apos;ART)</span>
        </div>

        <ol className={styles.steps}>
          <li className={styles.step}>
            <p className={styles.stepTitle}>Send a request</p>
            <p className={styles.stepBody}>
              Email {BUSINESS.email} or DM {BUSINESS.instagramHandle} with the subject “Data
              Deletion Request”.
            </p>
          </li>
          <li className={styles.step}>
            <p className={styles.stepTitle}>We verify your request</p>
            <p className={styles.stepBody}>
              Tell us your Instagram username and the comment link (or the comment text and
              approximate date). We never ask for a national ID or an ID copy.
            </p>
          </li>
          <li className={styles.step}>
            <p className={styles.stepTitle}>Deleted within 7 days</p>
            <p className={styles.stepBody}>
              We delete the comment text, user ID, username and processing logs from our
              database and confirm by reply.
            </p>
          </li>
        </ol>

        <section className={styles.section}>
          <h2 className={styles.h2}>1. How to Request Deletion</h2>
          <div className={styles.btnRow}>
            <a className={`${styles.btn} ${styles.btnPrimary}`} href={mailtoHref}>
              Request by email
            </a>
            <a
              className={`${styles.btn} ${styles.btnGhost}`}
              href={BUSINESS.instagramDmUrl}
              target="_blank"
              rel="noreferrer"
            >
              Send an Instagram DM
            </a>
          </div>
          <p className={styles.p}>
            Email: {BUSINESS.email} · Instagram: {BUSINESS.instagramHandle}. The email button
            opens a message with the subject and body pre-filled. Please include:
          </p>
          <ul className={styles.list}>
            <li>
              <strong>Your Instagram username</strong> — the account you used to comment.
            </li>
            <li>
              <strong>The comment link, or the comment text and approximate date</strong> — if you
              want a specific comment removed. To delete everything linked to your account, write
              “all records for this account”.
            </li>
            <li>An email address where you want the confirmation (automatic if you request by email).</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>2. What Is Deleted and What Is Not</h2>
          <TableWrap>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Deleted (within 7 days)</th>
                <td>
                  All records for your account stored in our database: comment text, comment ID,
                  Instagram-scoped user ID (IGSID), Instagram username, media ID, follow-check
                  result (follow status and reminder count), and delivery/processing logs
                  (status, error messages, timestamps, Meta API response details). Deleted
                  irreversibly.
                </td>
              </tr>
              <tr>
                <th scope="row">Cannot be deleted by us</th>
                <td>
                  (1) Instagram DMs already delivered — you can delete the conversation in your
                  Instagram inbox. (2) Comments you posted — you can delete them in Instagram.
                  (3) Information Meta retains itself — governed by Meta&apos;s privacy policy.
                </td>
              </tr>
            </tbody>
          </TableWrap>
          <p className={styles.note}>
            We do not hold your Instagram password or login credentials and never access your
            account to delete content on your behalf.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>3. What You Can Delete Yourself</h2>
          <ul className={styles.list}>
            <li>
              <strong>Your comment</strong> — in the Instagram app, press and hold your comment
              on the post to delete it.
            </li>
            <li>
              <strong>Received DMs</strong> — in your Instagram inbox, press and hold the
              conversation with {BUSINESS.instagramHandle} to delete or leave it.
            </li>
            <li>
              <strong>Don&apos;t tap the follow-check button again</strong> — if you do not tap
              the [Follow check] button, your follow status is never looked up.
            </li>
          </ul>
          <p className={styles.p}>
            Records already stored in our database are removed only when you request deletion as
            described in Section 1.
          </p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>4. Timeline and Confirmation</h2>
          <ol className={styles.numList}>
            <li>Once your request is verified, we complete deletion within 7 days.</li>
            <li>
              We confirm the result by email or Instagram DM. If the username and comment
              information do not match, we will tell you what else is needed to verify the
              request.
            </li>
            <li>
              If any information must be retained by law, we will tell you what and why. (We
              currently keep no personal data other than the comment/DM processing logs.)
            </li>
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>5. Contact / Privacy Officer</h2>
          <TableWrap compact>
            <tbody>
              <tr>
                <th scope="row">Name</th>
                <td>
                  {BUSINESS.representativeEn} ({BUSINESS.representative}), Representative of{' '}
                  {BUSINESS.nameKo}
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
            Full privacy policy: {BUSINESS.privacyUrl}
          </p>
        </section>
      </div>
    </LegalShell>
  );
}
