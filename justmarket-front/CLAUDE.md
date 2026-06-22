# justmarket — Claude 작업 가이드

## 프로젝트 경로
| 역할 | 경로 |
|------|------|
| 프론트엔드 (기본 작업 경로) | `C:\Users\editi\git\Final-Project-Frontend-\justmarket-front` |
| 백엔드 | `C:\Users\editi\git\Final-Project-Backend-` |

---

## 기술 스택

### 프론트엔드
- React + TypeScript + Vite
- 라우팅: wouter (`/` → HomePage, `/admin` → AdminPage, `/cart` → CartPage)
- 스타일: Tailwind CSS / 아이콘: lucide-react
- API 프록시: `/api` → `http://localhost:9090` (vite.config.ts)

### 백엔드
- Spring Boot 3.5.14 / Java 21
- JPA (Hibernate) + MariaDB / Swagger (springdoc-openapi)
- 포트: **9090**
- DB: `jdbc:mariadb://3.34.63.161:9721/justmarket`
- `spring.jpa.hibernate.ddl-auto=update`

---

## 프론트엔드 구조

```
src/
├── api/
│   ├── banner.ts       # /api/admin/banner
│   ├── popup.ts        # /api/admin/popup
│   ├── inventory.ts    # /api/admin/inventory
│   ├── category.ts     # /api/v1/categories
│   ├── vendor.ts       # /api/v1/vendors
│   ├── tag.ts          # /api/v1/tags
│   ├── order.ts        # /api/v1/admin/orders
│   └── cart.ts         # /api/v1/user/cart
├── components/
│   ├── admin/
│   │   ├── BannerManagement.tsx
│   │   ├── PopupManagement.tsx
│   │   ├── InventoryManagement.tsx
│   │   ├── CategoryManagement.tsx
│   │   ├── VendorManagement.tsx
│   │   ├── TagManagement.tsx
│   │   └── OrderManagement.tsx
│   ├── BannerSlider.tsx
│   ├── PopupModal.tsx
│   └── Header.tsx
├── pages/
│   ├── HomePage.tsx
│   ├── AdminPage.tsx   # 사이드바: 콘텐츠/상품/운영 그룹
│   └── CartPage.tsx
└── types/index.ts      # 모든 TypeScript 인터페이스 정의

public/
├── banner-sale.svg         # 1200×400 스카이블루→인디고, 30% OFF
├── banner-fresh.svg        # 1200×400 에메랄드, 신선식품/무료배송
├── banner-delivery.svg     # 1200×400 오렌지→레드, 무료배송 이벤트
├── banner-placeholder.svg  # 1200×400 회색 플레이스홀더
├── popup-event.svg         # 420×500 스카이블루→인디고, 30% OFF
├── popup-coupon.svg        # 420×500 바이올렛→핑크, 신규회원 쿠폰
├── popup-flash.svg         # 420×500 다크 네이비, FLASH SALE
└── popup-placeholder.svg   # 420×500 회색 플레이스홀더
```

### 프론트엔드 API 패턴
```typescript
// 모든 api/*.ts 파일에서 safeJson 헬퍼 사용 (빈 body 대응)
async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}
```

---

## 백엔드 구조

```
kr.gdu.just
├── JustmarketApplication.java      # @EnableJpaAuditing 포함
├── domain/
│   ├── banner/                     # 배너 관리 (내 코드)
│   │   ├── Banner.java             # @Table("banner"), BannerStatus enum (ORDINAL)
│   │   ├── BannerController.java   # /api/admin/banner
│   │   ├── BannerStatus.java       # INACTIVE(0), ACTIVE(1)
│   │   └── (Service/Repository/DTO)
│   ├── popup/                      # 팝업 관리 (내 코드)
│   │   ├── Popup.java              # @Table("popup"), enum (ORDINAL)
│   │   ├── PopupController.java    # /api/admin/popup
│   │   ├── PopupStatus.java        # INACTIVE(0), ACTIVE(1)
│   │   ├── CloseType.java          # SIMPLE(0), HIDE_TODAY(1)
│   │   └── (Service/Repository/DTO)
│   ├── inventory/                  # 재고 관리 (내 코드)
│   │   ├── Inventory.java          # @Table("inventory")
│   │   ├── InventoryController.java# /api/admin/inventory
│   │   ├── ChangeType.java         # IN/OUT/DIS/ADJ
│   │   └── (Service/Repository/History/DTO)
│   └── example/                    # 예제 코드 — 건드리지 않음
├── global/
│   ├── common/ApiResponse.java, BaseTimeEntity.java
│   ├── config/SwaggerConfig.java, WebConfig.java
│   └── error/ErrorCode.java, GlobalExceptionHandler.java
└── review/                         # 문서 파일 — 삭제 금지
    ├── GlobalExceptionHandlerReview_20260617.java
    └── InventoryTestGuide_20260617_100415.java
```

---

## ⚠️ 백엔드 수정 권한 규칙 (반드시 준수)

| 영역 | 규칙 |
|------|------|
| `domain/banner/`, `domain/popup/`, `domain/inventory/` | ✅ 바로 수정 가능 |
| `global/`, `application.properties` 등 공통 파일 | ⚠️ 수정 전 사용자에게 동의 확인 |
| 팀원 도메인 (추후 재병합 시) | ❌ 절대 수정 금지 (읽기만 가능) |

---

## API 엔드포인트 요약

### 배너 (`/api/admin/banner`)
- `GET /` — 전체 목록 / `GET /active` — 활성만
- `POST /` — 등록 / `PUT /{id}` — 수정 / `DELETE /{id}` — 삭제

### 팝업 (`/api/admin/popup`)
- `GET /` — 전체 목록 / `GET /active` — 활성만 / `GET /{id}` — 상세
- `POST /` — 등록 / `PUT /{id}` — 수정 / `DELETE /{id}` — 삭제

### 재고 (`/api/admin/inventory`)
- `GET /` — 전체 목록 / `POST /` — 등록
- `PATCH /product/{productId}` — 수정
- `GET /history/inout` — 입출고 이력 / `GET /history/disposal` — 폐기 이력

---

## 자주 쓰는 curl (Windows — 한글 인코딩 주의)

Windows에서 한글 포함 JSON은 **반드시 파일 방식**으로 전송:
```bash
# /tmp/req.json 파일 작성 후
curl -X POST http://localhost:9090/api/admin/banner \
  -H "Content-Type: application/json; charset=UTF-8" \
  --data-binary @/tmp/req.json
```
> `curl -d '한글...'` 는 CP949로 인코딩되어 깨짐 — 절대 사용 금지

---

## 트러블슈팅

### 팝업이 안 뜰 때
- 원인: localStorage `popup_hidden_v2_${id}` 에 오늘 날짜 저장됨
- 해결: 브라우저 F12 Console → `localStorage.clear()` 입력 → 새로고침
- 코드 수정으로 초기화: `PopupModal.tsx`의 `STORAGE_KEY` 키 이름 변경

### SVG 이미지 URL 입력
- 관리자 페이지 배너/팝업 등록 시 이미지 URL: `/banner-sale.svg` 형태
- `public/` 폴더 파일은 `/파일명` 으로 바로 접근 가능

### 서버 기동 실패 시 체크 순서
1. `application.properties` 설정 확인 (포트 9090, DB 접속)
2. MyBatis mapper XML이 없는 Java 인터페이스를 참조하는지 확인
3. Redis 관련 오류 → `spring.autoconfigure.exclude` 설정 필요 여부 확인
