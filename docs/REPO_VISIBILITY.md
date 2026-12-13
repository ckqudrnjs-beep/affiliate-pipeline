# 저장소 공개/비공개와 게임 복제 막기

> 최종 갱신: 2026-12-13 · BK 질문 '오락실 게임 깃허브에서 누가 가져가도 모르는건가?'(12/13)

## 결론 (2026-12-13)
- **지금은 공개 유지 + 저작권 표시.** 루트 [LICENSE](../LICENSE)(모든 권리 보유, 한·영), [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)(남의 자료 라이선스 그대로), 게임 JS 맨 위 머리말, 5락실 이용약관 6조 강화.
- 비공개 전환은 **보류**: 무료 Actions 시간(월 2,000분)을 이미 넘게 쓰고 있다(아래 숫자). 넘으면 기본 지출 한도 $0 이라 그 달 남은 기간 자동 쇼츠·게시 작업이 멈춘다.
- 누가 가져갔는지는 알 수 없다. GitHub Insights → Traffic 에 최근 14일 복제(clone) 횟수만 보인다.
- 웹게임은 사이트에서 돌아가는 순간 코드가 브라우저로 내려가므로, 저장소를 비공개로 해도 게임 코드 자체는 사이트에서 가져갈 수 있다. 비공개의 실제 이득은 계획 문서(docs/)와 아직 안 연 게임이 검색·AI 요약에 덜 노출되는 것.

## GitHub Actions 사용량 (2026-12-13 측정, gh api 작업(job) 시간, 작업마다 분 단위 올림 = 비공개 때 청구 방식, 모두 ubuntu = 1배)
| 기간 | 청구 기준 분 |
|---|---|
| 최근 30일(11/13~12/12) | **약 3,560분** (11/28 credit-burn 일회성 488분 빼면 약 3,070분) |
| 최근 14일(11/29~12/12) | 1,271분 → 30일 환산 **약 2,720분** |

최근 14일 많이 쓴 작업: posters 224분, raksil-voice-shorts 144, raksil-shorts 137, claude-jobs 128, raksil-longform 104, indexnow 89, daily 46, yt-early 38, drive-backup 34, api-check 33.
Cloudflare Pages 빌드는 Cloudflare 에서 돌아서 이 숫자에 안 들어간다.

## 비공개로 바꾸려면 (선택지)
| 방법 | 월 비용 | 메모 |
|---|---|---|
| A. 공개 유지 + 저작권 표시 (지금) | 0원 | 복제를 기술로 막지는 못하지만 신고·삭제 요청 근거 |
| B. 비공개 + 초과분 결제 | 약 700~1,100분 초과 × $0.006 ≈ **$4~7** | 결제 수단 등록 + 지출 한도 설정 필요. 안 하면 2,000분에서 작업 멈춤 |
| C. GitHub Pro($4/월, 3,000분) | **$4** (+가끔 초과분) | 지금 사용량이 2,700~3,100분이라 경계선 |
| D. Actions 를 2,000분 아래로 줄인 뒤 비공개 | 0원 | posters(주 480분/월)·indexnow 등 줄이기 작업 필요, 쇼츠 품질에 영향 없는지 먼저 확인 |

추천 순서: A 유지 → 실제 베낀 사이트·앱을 발견하면 신고(LICENSE 근거) → 그래도 필요하면 D 검토 후 비공개.
(비용 규칙 12/13: 매출로 이어질 확률이 높은 곳에만 돈을 씀 → B·C 는 지금 추천 안 함.)

가격 근거: https://docs.github.com/en/billing/reference/actions-runner-pricing , https://github.blog/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-GitHub-Actions/

## 다시 재는 법
`gh api repos/ckqudrnjs-beep/affiliate-pipeline/actions/runs?created=시작..끝` (검색 결과는 1,000개까지만 나오므로 7~20일씩 나눠서) → 각 run 의 `/jobs` 에서 `completed_at - started_at` 을 분으로 올려 더한다.
