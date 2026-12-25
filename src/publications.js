import {escapeHTML as esc} from './core.js';

// Publication logos.
//
// To add one, give the publication's name as Sona shows it (the article's source), any other names it
// goes by, the web domains its articles come from, and its logos:
//   wordmark  the wide logo, used in the reader, on shelf headings and at the top of the publication sheet
//   icon      a square mark, used in Import's "Your sources" (optional; without it Sona draws a monogram)
// A logo is either SVG markup (paste the file's <svg>…</svg>; fills of currentColor follow the app's text
// colour, so one file works on the dark background) or an image URL / data: URL for PNGs, which read best
// as white or light versions. A publication without a logo keeps its name set as text.
export const PUBLICATIONS = [
  {name: 'The Hollywood Reporter', aliases: ['Hollywood Reporter', 'THR'], domains: ['hollywoodreporter.com'], site: 'https://www.hollywoodreporter.com/', wordmark: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 421.291 98.115"><path d="M400.157 37.746l-2.864 9.313c-5.224 17.109-12.849 22.056-17.19 22.056-3.631 0-5.126-2.621-5.126-8.619 0-17.084 11.158-37.637 19.7-37.637 4.28 0 8.198 5.871 5.48 14.887zm21.089-37c.142-.49-.061-.744-.44-.744h-16.969a.708.708 0 00-.759.711c0 .318.175.5.428.5h7.749l-9.045 29.7c-.28-5.744-3.8-9.488-9.036-9.488-12.881 0-26.718 16.191-26.718 31.566 0 12.065 6.753 17.443 12.936 17.443 5.311 0 10.9-4.214 14.986-12.539-1.58 8.622 2.1 12.539 7.7 12.539 4.065 0 8.175-2.8 14.037-16.972.194-.467-.042-.774-.514-.774a.653.653 0 00-.656.461c-5.578 12.817-8.7 14.965-10.751 14.965-1.956 0-3.03-1.441-1.012-8.232zm-91.622 58.256c0-8.844 4.628-25.76 11.553-32.91a9.79 9.79 0 017.2-3.412c4.2 0 7.192 2.6 7.192 10.179 0 8.844-4.629 25.758-11.552 32.91a9.793 9.793 0 01-7.2 3.413c-4.205 0-7.193-2.6-7.193-10.18zm34.381-18.6c0-11.2-7.835-18.98-16.34-18.98-14.248 0-26.48 14.818-26.48 30.031 0 11.2 7.834 18.978 16.339 18.978 14.251.004 26.481-14.814 26.481-30.025zm-68.356-14.31a9.794 9.794 0 017.2-3.412c4.2 0 7.192 2.6 7.192 10.179 0 8.844-4.63 25.758-11.554 32.91a9.787 9.787 0 01-7.193 3.413c-4.206 0-7.193-2.6-7.193-10.18-.004-8.844 4.623-25.76 11.548-32.91zm-3.652 44.343c14.248 0 26.481-14.818 26.481-30.029 0-11.2-7.835-18.98-16.34-18.98-14.249 0-26.482 14.818-26.482 30.031 0 11.197 7.835 18.978 16.341 18.978zm-23.842-48.742a5.275 5.275 0 10-.1 10.549 5.133 5.133 0 004.8-3.266 18.544 18.544 0 01.27 3.186c0 16.119-13.839 36.322-23.561 36.322-3.313 0-5.6-2.1-2.514-10.951l10.767-34.908h-9.81l-6.781 22.064c-5.164 16.422-12.823 23.795-17.335 23.795-3.052 0-4.841-2.236-2.512-9.8l10.713-35.311c.14-.488-.063-.744-.442-.744h-16.282a.709.709 0 00-.758.713c0 .318.174.5.428.5h7.063l-8.989 29.351c-3.463 11.258 1.782 17.246 9.538 17.246 5.514 0 11.382-5.99 15.575-15.06-1.8 9.248 2.743 15.06 9.479 15.06 14.192 0 26.981-23.2 26.981-38.687 0-7.498-2.791-10.059-6.53-10.059zm-107.576 31a.651.651 0 00-.654.461c-5.578 12.817-8.7 14.965-10.751 14.965-1.957 0-3.03-1.441-1.014-8.232L166.228.748c.141-.49-.062-.744-.442-.744h-16.282a.708.708 0 00-.758.711c0 .318.176.5.428.5h7.062L139.594 55.66c-2.719 9.967.982 14.775 7.464 14.775 4.064 0 8.174-2.8 14.037-16.972.192-.467-.042-.774-.52-.774zm-25.134 0a.653.653 0 00-.655.461c-5.577 12.817-8.7 14.965-10.751 14.965-1.957 0-3.029-1.441-1.013-8.232L141.093.748c.141-.49-.062-.744-.441-.744H124.37a.708.708 0 00-.758.711c0 .318.175.5.427.5h7.063L114.459 55.66c-2.718 9.967.983 14.775 7.465 14.775 4.064 0 8.174-2.8 14.037-16.972.192-.467-.043-.774-.516-.774zm-43.33 13.08a9.785 9.785 0 01-7.194 3.413c-4.206 0-7.193-2.6-7.193-10.18 0-8.844 4.627-25.758 11.553-32.91a9.788 9.788 0 017.194-3.412c4.206 0 7.193 2.6 7.193 10.179 0 8.84-4.629 25.754-11.553 32.906zm3.653-44.343c-14.248 0-26.481 14.818-26.481 30.031 0 11.2 7.836 18.978 16.34 18.978 14.249 0 26.48-14.818 26.48-30.029 0-11.203-7.832-18.984-16.339-18.984zm-29.4 46.6h-9.031L77.769 1.216h8.393a.707.707 0 00.758-.711c0-.318-.174-.5-.427-.5H59.167a.708.708 0 00-.758.711c0 .318.175.5.428.5h8.4l-9.908 32.409H30.175l9.912-32.414h7.795A.708.708 0 0048.64.5c0-.32-.174-.5-.428-.5H20.885a.708.708 0 00-.758.711c0 .318.175.5.428.5h9.005L9.128 68.025H.759a.708.708 0 00-.759.713c0 .319.175.5.428.5h27.326a.708.708 0 00.758-.711c0-.318-.174-.5-.428-.5h-8.429l10.149-33.191h27.155L46.81 68.025h-7.769a.707.707 0 00-.758.713c0 .319.174.5.427.5h27.326a.708.708 0 00.758-.711c0-.32-.175-.502-.428-.502zm100.587-44.692c0 .242.121.392.311.412a10.02 10.02 0 001.33.086h5.728l-.145.865-8.737 28.432c-3.438 11.426 1.829 17.236 9.454 17.3a8.467 8.467 0 001.11-.061c4.928-.582 10.148-5.518 14.367-14.492.008-.016-.108.371-.1.355l-7.267 23.5c-3.915 13.008-8.613 16.834-13.7 16.969a18.647 18.647 0 01-3.115-.182c-3.695-.535-6.369-2.093-7.757-4.326a5.3 5.3 0 003.454.942 5.436 5.436 0 004.036-2.364 5.5 5.5 0 00.912-3.441 5.432 5.432 0 00-2.633-4.305 5.371 5.371 0 00-3.083-.734 5.474 5.474 0 00-4.705 3.435 6.834 6.834 0 00-.495 2.9c.181 4.844 4.649 8.617 11.046 9.25a20.6 20.6 0 002.116.1c9.835-.071 19.762-5.014 24.9-21.858l16.353-53.496h-9.812l-4.582 14.924c-.061.2-1.495 4.861-1.56 5.047-5.806 18.726-13.266 25.755-17.957 25.879a5.083 5.083 0 01-1.029-.08c-2.479-.477-3.556-3.049-1.976-8.516l11.017-36.508c.1-.363-.041-.56-.291-.592a9.911 9.911 0 00-1.759-.152h-13.574c-.058 0-1.207.019-1.238.051a.653.653 0 00-.619.66zm69.586 57.291l-1.253 4.051h10.336l-1.328 4.341h-10.351l-1.308 4.231h12.976l-1.339 4.4h-19.013l6.551-21.428h19.015l-1.348 4.4zm-19.69-.375h-5.942l-1.832 5.994h5.471c2.463 0 4.023-.727 4.685-2.885l.059-.189c.583-1.906-.18-2.92-2.441-2.92zm8.564 3.4l-.16.524c-.9 3.027-3.149 4.867-6.769 5.548l3.813 7.926h-6.376l-3.247-7.361h-4.835l-2.249 7.361h-6.052l6.553-21.428h12.223c6.173.002 8.436 3.057 7.099 7.432zm91.063-3.4h-5.942l-1.832 5.994h5.471c2.463 0 4-.727 4.658-2.885l.059-.189c.583-1.906-.153-2.92-2.417-2.92zm8.564 3.4l-.161.524c-.9 3.027-3.15 4.867-6.768 5.548l3.813 7.926h-6.376l-3.248-7.361h-4.834l-2.249 7.361h-6.052l6.553-21.428h12.223c6.173.002 8.432 3.057 7.099 7.432zm62.7-3.4H381.8l-1.832 5.994h5.471c2.462 0 4.024-.727 4.685-2.885l.058-.189c.582-1.906-.179-2.92-2.441-2.92zm8.564 3.4l-.16.524c-.9 3.027-3.15 4.867-6.769 5.548l3.813 7.926h-6.377l-3.247-7.361h-4.834l-2.25 7.361h-6.05l6.552-21.428h12.224c6.172.002 8.435 3.057 7.097 7.432zm-24.81-3.027l1.348-4.4h-19.015l-6.554 21.427h19.014l1.339-4.4h-12.975l1.309-4.231h10.351l1.328-4.341h-10.337l1.254-4.051zm-106.3-.375h-5.4l-2.021 6.623h5.072c2.56 0 4.1-.848 4.716-2.875l.144-.475c.722-2.367.048-3.271-2.511-3.271zm8.713 3.594l-.24.767c-1.317 4.323-4.269 6.305-10.194 6.305h-6.937l-2.057 6.734h-6.051l6.551-21.428h11.268c6.826.002 8.975 3.331 7.66 7.624zm75.039-3.219l1.348-4.4h-21.2l-1.348 4.4h7.8l-5.211 17.025h6.083l5.21-17.025zm-154.9-64.186l2.034-6.656h6.393l-2.034 6.656h4.817l5.027-16.443h-4.81l-1.92 6.281h-6.393l1.921-6.281h-4.818l-5.028 16.443zm-17.324 0h4.808l3.943-12.89h5.289l1.085-3.553h-16.14l-1.087 3.553h6.053zm46.44 0l1.087-3.554h-9.694l.9-2.9h7.943l1.073-3.506h-7.932l.907-2.933h9.656l1.091-3.553h-14.5l-5.02 16.448zm70.011 69.118c.974-3.221-.573-5.268-4.4-5.268-3.486 0-5.378 1.555-6.324 4.65l-1.042 3.381c-.974 3.221.574 5.268 4.4 5.268 3.486 0 5.378-1.555 6.324-4.651m-15.553-4.552c1.873-6.127 5.957-8.621 13.373-8.621 6.955 0 11.059 3.845 8.82 11.16L298 89.494c-1.873 6.127-5.957 8.621-13.373 8.621-6.955 0-11.059-3.846-8.82-11.16z" fill="currentColor"/></svg>', icon: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAACl1BMVEUAAAC/QEDMMzPVKyvbJCTVHCvXGyjcIyPeISzVICvWHynZHCbbJCTcIyvWIinXIijYISfZICbYISfZICnZHynaIijYISfZICnaIijaIijaICjZISnaISjaICjYICfZIinZISnZISjaISjaICfYICfZISjaISjYICnZIijZIijZISjZISjZICjaIifaIinYISjZIinZISjYISjZISjZISjZISnZISjZISjYIijZISjZISfZISjZISjZISjZICnZISjZISjZISjaISjZISjZISjZISjZISjYISjZISjZISjZISjZISjZISjZISjZISjZIinZIyrZJCvaJCvaJSzaJi3aKC/aKTDaKjDbKzHbLDPbLTTbLjXbLzXcMDbcMjjcMzrcNDvcNTvdNjzdOT/dO0HePUPePkTeP0XeQEbfQUffQ0nfRErfRUvfRkvfRkzgSlDgS1DgTFHhTVPhTlThUFbhUVbhUlfhU1jiU1niVlviV1zjWV7jWmDjXWLkX2TkYWbkY2jkZGnlZ2vma3Dmb3TncHXnc3fndXnodnvod3voeX3oen7oe3/ofIDpfYHpfoLpf4PpgYXqgobqg4bqhYnriYzrio7rjJDrjZHskpbtlJftlZjtl5vumZzump3um57unJ/unaDunaHvoKPvoaTvpKbvpKfwpajwpqnwqKvxq67xrK/xrbDxrrHxr7HxsLLysbPytbfzt7nzuLrzuLv0v8H0wML1xMb1xsj2ysz2zc73ztD30NH30dL309T41df41tf419j52tv52tz529z53d753t/64OH64eL64uP75eb76er76uv87Oz87u798vL99PT99fX99fb+9vf+9/f++Pj++fn++vr++/v+/Pz//f3//v7///8DsjJ4AAAATnRSTlMABAUGBxITFhcYGRscJCUmJyhOUFFTVldZWmBkZmdoamtsbW5vc3R3eICMjY6PkJG2t7nHyMnKy83Oz9DY29zd6+3u8fLz9PX4+fr7/P5cmvNJAAAAAWJLR0TcB2CDtwAAArpJREFUGBmVwYd/jAcYwPFH6MkQm6C1Yo8TQpGSEsldhLtfQq1asXejFZtqI7ZWSW2xV2MLqb137NmS549x73v38Ulyl9x736/4iWgcF584YNCgAYnxcY0iJAhbq16U0TPWJhWr0SUVP057lAQW1tpBQKkdqkkAtftQoe9qiZ8GDiqRUl/KaTKYSrmaSRlNCSpWSmngIihXPfkiOhkLHHXEp2ofLEkIE6/2WNRWTFFOLHJEiqELlnUSD1sqljltItKKELQQkV6E4FuRSDchcIdLY0yPPpwuKNGigme6ZMVZ1TuHx+y6r/+d2jj36Ast3n/y6p/pmGIkDsMM3US2fprAvpdDmag6HzihhXjc0k1QqH9jsks8hs3XMtipN2FrIazSFxlAsa4HMj/pNDiu5zF1lX4YLvwEV3Q3rN0Ap/QcMEd1CrBaH0D6bf0LU6IkYciB0f/rUsiaRPpTXQPk6V08zughWKcF6Zj6Sxo+K/XVDxjmasmR/Pz8J3oAyHiul/65XrAIn4GShs8xvYhpm94Ghr/VX4F5+m4Ey9+vxWegJOHzWP/AdFnzgRX6bgSwQ/+FcfpmCF795Xu8ZqpOxzDqgy4DDmoRHlc0D2apjh+ShSFR4vHarA8x/a6vhgH3dAsw5qPOhoVaMjRnHYauEodh8uIbenPheMhcUKTFi8bOXqW6/eeR8/ZoydKpZL7WLeeGYbBLIwzZuYbJkJVrmPBbrkfOpFzDL5C9N+9HTA0l3E0I3OEiPQlBdxGJJQTNRcTmxDKnTTzsWNZRDFFOLEqJEFM7LGojXmEJWNI7THyik7HAUVu+qO8iKFddKeUbgnF/LWU0GUylXE2lnHopVCK5rvipmUCFekdLAFVapxBQaoeqElhkZyd+nJ0ipGK2lj3clOLu3uIrCaJ6jL1b36S0tKS+3ewx1aW8z5MggK6GE062AAAAAElFTkSuQmCC'},
  {name: 'Compact', aliases: ['Compact Magazine'], domains: ['compactmag.com'], site: 'https://www.compactmag.com/', wordmark: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 218.1 81.4"><path fill="currentColor" d="M12.9 81.4Q6.5 81.4 3.3 77.3Q0 73.1 0 64.8L0 16.6Q0 11.1 1.4 7.4Q2.9 3.7 5.8 1.8Q8.6 0 12.9 0Q26.7 0 24.4 22.2L23.9 26.2L16.6 26.2L16.6 22.2L16.6 19.5Q16.7 13.3 16.1 10.6Q15.5 7.9 13.1 7.9Q10.9 7.9 9.8 10Q8.8 12.2 8.8 16.6L8.8 64.8Q8.8 69.1 9.8 71.3Q10.8 73.5 12.8 73.5Q15.2 73.5 15.9 70.8Q16.6 68.1 16.6 64.8L16.6 54.7L23.9 54.7L24.4 64.8Q24.7 73 21.8 77.2Q18.9 81.4 12.9 81.4M42.3 0Q46.9 0 49.8 2.3Q52.6 4.7 53.9 9.5Q55.2 14.3 55.2 21.9L55.2 59.5Q55.2 70.8 52.2 76.1Q49.2 81.4 42.4 81.4Q37.8 81.4 35 79.1Q32.1 76.7 30.8 71.9Q29.5 67.1 29.5 59.5L29.5 21.9Q29.5 10.6 32.5 5.3Q35.5 0 42.3 0M46.4 59.5L46.4 21.9Q46.4 14.7 45.5 11.3Q44.5 7.9 42.3 7.9Q40.2 7.9 39.3 11.4Q38.3 14.8 38.3 21.9L38.3 59.5Q38.3 66.7 39.3 70.1Q40.2 73.5 42.4 73.5Q44.5 73.5 45.5 70.1Q46.4 66.6 46.4 59.5M66.8 7.9L67.2 27.8L67.2 80.4L60.8 80.4L60.8 1L75.9 1L80 41.6L81.5 65.7L80 69.4L81.5 41.3L85 1L98.8 1L98.8 80.4L90 80.4L90 28.1L90.2 7.9L82.6 80.4L74.7 80.4L66.8 7.9M113.2 80.4L104.4 80.4L104.4 1L117.1 1.1Q123.4 1.2 126.2 5.2Q129 9.1 129 19L129 29.4Q129 39.4 126.2 43.6Q123.4 47.7 117.1 47.4L113.2 47.2L113.2 80.4M113.2 40.5L115.1 40.5Q117 40.5 118 39.7Q119.1 38.8 119.6 36.4Q120.2 34 120.2 29.4L120.2 19Q120.2 14.4 119.6 12Q119.1 9.6 118 8.8Q117 7.9 115.1 7.9L113.2 7.9L113.2 40.5M142.2 1L149.9 1L159.6 80.4L149.7 80.4L142.2 1M146.4 1L138.1 80.4L130.7 80.4L140.4 1L146.4 1M135.5 67.5L135.5 60.6L153.9 60.6L153.9 67.5L135.5 67.5M176 81.4Q169.6 81.4 166.4 77.3Q163.1 73.1 163.1 64.8L163.1 16.6Q163.1 11.1 164.6 7.4Q166 3.7 168.9 1.8Q171.7 0 176 0Q189.8 0 187.5 22.2L187 26.2L179.7 26.2L179.7 22.2L179.7 19.5Q179.8 13.3 179.2 10.6Q178.6 7.9 176.2 7.9Q174 7.9 173 10Q171.9 12.2 171.9 16.6L171.9 64.8Q171.9 69.1 172.9 71.3Q173.9 73.5 175.9 73.5Q178.3 73.5 179 70.8Q179.7 68.1 179.7 64.8L179.7 54.7L187 54.7L187.5 64.8Q187.8 73 184.9 77.2Q182 81.4 176 81.4M190.3 8.9L190.3 1L218.1 1L218.1 8.9L208.5 8.9L208.5 80.4L199.8 80.4L199.8 8.9"/></svg>', icon: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAMWSURBVGhD7ZnbTxNBFIdbaC3SII2gPojRBw3xAV9UQFolBiMgVzGUixeqtfSChUDQBNAAXohiICKFEixGiCYmPhATTIyAgjHqf/UzZ2phd/aBZHe2tMk+fC+zu5PzdeZMZ86Yvr3uRDpj4hvSDUNgt9FFYD0SwGY0hJ9zcTaiQaxN+xXviUCowOq0nwX7frQdAx0V8NYX425DCUZ9lVge92BjNqj4RivCBFan4wIdNWeQY7fBZDLJOHLIgfFwLRPkv9WCMAEKzFNzVhG4lJxsG94+dOP7TEDxvVqECKzPBPDuUSuybFZF0DxVpYVCR0GIACUqzXVpoPm5djwLVGMseAX792VvtzvsWH7hEZbUQgR+zAZxruioTMDXUII/sTB+x8KodZ7cas8wmzH7oEnYNNIsQMn7dcqH4wV5MoHJnnomRqNDMtJnT/xV2IiGFH2pQYCAH18mvTh8IHcrwMyMDLwZaGa/8uZcCD0t52UCgx0VrJ3vSw26CFgtmVgYiq82FGhv2wWZwJDnUnoLpPwU2klgqq+R5QfflxqSItDd4tp6ZjabsTjcyvZLfF9q0F2AAo0NuRF2uxj918uxMullqxfflxp0F6B3SCKxM6URERU8kRQBPTEEDAGNGAKGgEYMAUNAI0kRWIv42e4zAd+HFnQXoICfd9XAeeoYo7K0EJ9f3mbf8X2pQXeB+HZ6+0hps1rw8ekNNip8X2pIioD0QLPXZsXSSFv6nAd4AYslE7FBcQmedAE6kc3cT6m6kFKAyirzkrKKNAeIV70NwlYjAQLxwtaJgnxZkBPddf8LW124VX06dUeAoEBpiZQK3Kkrxt+FMH7Nd6GsaPtZ1h4LFodTKIkJOut2NpbKBKigO+K7jL72chZ0or3goINNuZT5HyCovL403IbsrJ3L69cuFgmryhFCBIjNaFAxCjx5Djs+PG4XNn0IYQKUzOsRP4JNZexugA+ekjzSf1X4PZkwAWKVjUQIn8ZusvrnvWYnut0udje2MuEVtnRKESqQgPY5dI2UKGZR4KKSlkcXgWRiCOw2aS/wDzM8rLScwgWiAAAAAElFTkSuQmCC'},
];

const norm = s => String(s || '').trim().toLowerCase();
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

// Match by name or alias first, then by the article's web address.
export function findPublication(source, url = '', list = PUBLICATIONS) {
  const n = norm(source), h = host(url);
  return list.find(p => norm(p.name) === n || (p.aliases || []).some(a => norm(a) === n))
    || (h ? list.find(p => (p.domains || []).some(d => h === d || h.endsWith('.' + d))) : null)
    || null;
}

// Inline SVG without scripts, event handlers or a fixed size, so CSS sizes it.
function cleanSvg(svg) {
  return String(svg)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/<svg\b([^>]*)>/i, (m, attrs) => '<svg' + attrs.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '') + ' aria-hidden="true" focusable="false">');
}

function logo(src, label, cls) {
  if (!src) return '';
  if (/^\s*<svg[\s>]/i.test(src)) return `<span class="pub-logo ${cls}" role="img" aria-label="${esc(label)}">${cleanSvg(src)}</span>`;
  if (/^(https:\/\/|\/(?!\/)|data:image\/(png|jpeg|webp|svg\+xml)[;,])/i.test(src)) return `<img class="pub-logo ${cls}" src="${esc(src)}" alt="${esc(label)}" decoding="async">`;
  return '';
}

const remoteAsset = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.') ? url.href : '';
  } catch { return ''; }
};

function publisherImage(src, label, cls, fallback) {
  const url = remoteAsset(src);
  return url ? `<img class="pub-logo ${cls}" src="${esc(url)}" alt="${esc(label)}" referrerpolicy="no-referrer" data-publisher-image hidden>${fallback}` : fallback;
}

export const hasLogo = (source, url = '', list, article) =>
  Boolean(logo(findPublication(source, url, list)?.wordmark, '', '') || remoteAsset(article?.publisherWordmark));

// The publication's wordmark, or its name as text when there's no logo.
export function wordmark(source, url = '', {cls = '', list, article} = {}) {
  const p = findPublication(source, url, list), name = String(source || p?.name || '').trim();
  if (!name) return '';
  const classes = ('pub-wordmark ' + cls).trim();
  const fallback = `<span class="pub-name ${cls}">${esc(name)}</span>`;
  return logo(p?.wordmark, name, classes) || publisherImage(article?.publisherWordmark, name, classes, fallback);
}

// A square mark: the publication's icon, or a monogram of its first letter.
export function pubIcon(source, url = '', {list, article} = {}) {
  const p = findPublication(source, url, list), name = String(source || p?.name || '').trim();
  const fallback = `<span class="pub-monogram" aria-hidden="true">${esc(name.replace(/^the\s+/i, '').charAt(0).toUpperCase() || '·')}</span>`;
  const site = remoteAsset(url);
  const icon = remoteAsset(article?.publisherIcon) || (site && new URL('/favicon.ico', site).href);
  return logo(p?.icon, name, 'pub-icon') || publisherImage(icon, name, 'pub-icon', fallback);
}

// Where "open the site" goes: the listed homepage, else the article's own site.
export function siteOf(source, url = '', list) {
  const p = findPublication(source, url, list);
  if (p?.site) return p.site;
  try { return new URL(url).origin + '/'; } catch { return ''; }
}
