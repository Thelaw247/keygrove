"""Write the Python and C++ practice lines in site/codelines.js.

    python tools/make_code_lines.py

Every line comes from the patterns below, which were written for Keygrove; none are copied from other
projects. «a|b|c» means "one of these"; choices marked «=a|b» move together,
so names in a line match. To add practice, add a pattern: up to 90 lines are drawn per topic.
"""
import itertools, json, random, re
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "site" / "codelines.js"
PER_TOPIC, AT_LEAST = 90, 60

PY = {
"vars": ("Variables and maths", """
«count|total|score|index» = 0
«speed|voltage|height|weight» = «3.3|9.81|0.5|12.0|0.0»
«area|size» = «width * height|math.pi * radius ** 2|side ** 2|0.5 * base * height»
average = sum(«scores|readings|times|marks») / len(«scores|readings|times|marks»)
«total|score|energy|cost» += «price * quantity|points|power * hours|tax»
x, y = «y, x|0, 0|point|pos[0], pos[1]»
«=minutes, seconds|hours, minutes|rows, extra» = divmod(«elapsed|total|count», 60)
distance = math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)
is_«even|leap|ready|valid» = «number|year|state|code» % «2|4» == 0
«=celsius|temp_c» = («=fahrenheit|temp_f» - 32) * 5 / 9
MAX_«SPEED|RETRIES|USERS|LENGTH» = «10|255|1_000»
remaining = «=limit|capacity|budget|goal» - «=used|filled|spent|done»
«=current|resistance|power» = round(«=volts / ohms|volts / amps|volts * amps», «1|2|3»)
"""),
"strings": ("Strings and f-strings", """
print(f"«=Total|Score|Speed|Distance»: {«=total|score|speed|distance»:«.1|.2|.3»f}")
name = input("«What is your name|Who is playing|Enter a name»? ").strip()
«=first, last|user, domain|key, value» = «text|line|entry».split("«=,|@|:»")
message = "«Hello|Welcome back|Good luck», " + name + "!"
return f"{«=first|title|city»} {«=last|name|country»}".title()
words = «line|text|sentence».lower().split()
if «name|word|path».startswith("«a|pre|temp»"):
«clean|label|result» = «text|title|raw».replace("«_|-|,»", " ")
path = "«data|logs|images»/" + filename + ".«csv|txt|png»"
print("«-|=|*»" * «20|40|60»)
«initials|code» = "".join(word[0] for word in «names|words|parts»)
print(f"{«name|item|label»:<10} {«price|value|amount»:>8.2f}")
"""),
"lists": ("Lists and slicing", """
«scores|names|readings|items» = []
«scores|names|readings|items».append(«value|entry|sample»)
«=first|last|third» = «numbers|names|items»[«=0|-1|2»]
«=top|recent|sample|inner» = «scores|events|rows»[«=:3|-5:|::2|1:-1»]
«scores|names|prices».sort(reverse=«True|False»)
backwards = «letters|numbers|steps»[::-1]
grid = [[0] * «cols|width|8» for _ in range(«rows|height|8»)]
«=colours|sizes» = ["«=red|small»", "«=green|medium»", "«=blue|large»"]
if «item|name|target» not in «basket|seen|visited»:
«=biggest|smallest» = «=max|min»(«scores|prices|heights»)
«queue|stack|tasks».pop(«0|»)
grid[«=row|y»][«=col|x»] = «1|value|" "»
combined = «=left|odds|mine» + «=right|evens|yours»
"""),
"dicts": ("Dictionaries", """
«=stock|ages|prices» = {"«=apple|maya|pen»": «3|12|20», "«=pear|sam|cup»": «5|14»}
«counts|totals|votes»[«word|name|key»] = «counts|totals|votes».get(«word|name|key», 0) + 1
for «=name, score|key, value|city, temp|item, price» in «=results|settings|weather|menu».items():
if "«name|email|id»" in «user|record|form»:
del «cache|stock|sessions»[«key|item|user_id»]
«config|options|player»["«speed|volume|level»"] = «10|50|level + 1»
«names|labels|keys» = sorted(«table|prices|ages».keys())
«value|colour|port» = settings.get("«value|colour|port»", «None|"green"|8080»)
best = max(«scores|votes|ages», key=«scores|votes|ages».get)
«merged|config» = {**«=defaults|base», **«=overrides|custom»}
student = {"name": «name|"Maya"», "marks": [«80, 92|75, 88, 91»]}
print(«=menu|phonebook|inventory»["«=soup|maya|bolts»"])
"""),
"flow": ("If, for and while", """
if «score|speed|temp» «>=|<|==» «limit|target|100»:
elif «score|speed|temp» > «50|minimum|0»:
for «i|step|row» in range(«10|1, 11|0, 100, 5|len(data)»):
for «=i, name|n, line|row, value|i, mark» in enumerate(«=names|lines|values|marks»):
for «=a, b|x, y|name, mark» in zip(«=left, right|xs, ys|names, marks»):
while «lives|tries|fuel» > 0 and not «done|solved|finished»:
while «=low|left» «<=|<» «=high|right»:
if not «items|text|connected»:
if «0|low» «<=|<» «x|value|index» < «width|high|size»:
return «True|None|total» if «found|empty|ready» else «False|-1|default»
if «age|level|hours» > «12|18» and «has_ticket|member|logged_in»:
for «=letter|word|line|item» in «=word|sentence|file|basket»:
"""),
"funcs": ("Functions", """
def «=area|perimeter|volume»(«=width, height|w, h|w, h, d»):
def «greet|welcome|invite»(name, «greeting="Hello"|times=1|loud=False»):
return «width * height|2 * (width + height)|a if a > b else b|total / count»
def «mean|largest|spread»(values: list[float]) -> float:
def «add|multiply|combine»(*«numbers|values|parts»):
def «configure|draw|connect»(**«options|settings»):
result = «solve|convert|estimate»(«x|value|sample», «precision=3|unit="cm"|steps=100»)
return «low|start|name», «high|end|score»
«=double|square|half» = lambda x: x «=* 2|** 2|/ 2»
assert «=area|add|power»(«=2, 3|1, 5|2, 3») == «=6|6|8»
return «=factorial|total_to|power_of_two»(n - 1) «=* n|+ n|* 2»
print(«clamp|scale|wrap»(«value|angle|x», «0, 255|-180, 180»))
"""),
"classes": ("Classes", """
class «Robot|Sensor|Player|Account»:
class «=Dog|Truck|Circle|Laser|Cat|Bus»(«=Animal|Vehicle|Shape|Tool|Animal|Vehicle»):
def __init__(self, «name|pin|radius|owner»):
self.«name|pin|radius|owner» = «name|pin|radius|owner»
super().__init__(«name|wheels|colour»)
def «move|read|draw|reset»(self):
def __str__(self) -> str:
return f"{self.«name|owner|label»} ({self.«level|balance|size»})"
self.«balance|energy|x» += «amount|10|self.speed»
self._«items|history|log».append(«item|entry»)
«=robot|player|sensor|account» = «=Robot|Player|Sensor|Account»(«"Bolt"|name|»)
if isinstance(«shape|other|pet», «Circle|Robot|Dog»):
return self.«width * self.height|total / self.count|speed * self.time»
@«property|staticmethod|classmethod»
"""),
"comp": ("Comprehensions and lambdas", """
«=squares|cubes» = [n «=** 2|** 3» for n in range(«10|1, 6|20»)]
evens = [n for n in «numbers|range(50)|values» if n % 2 == 0]
lengths = {word: len(word) for word in «words|names|titles»}
«names|words».sort(key=lambda «w|s»: (len(«w|s»), «w|s»))
«total|points|bill» = sum(«=item.price|row[2]|p.score» for «=item|row|p» in «=basket|rows|players»)
unique = {«=w|c|name».lower() for «=w|c|name» in «=words|text|names»}
by_«age|score|date» = sorted(«people|results», key=lambda p: p["«age|score|date»"])
«pairs|points» = [(x, y) for x in «xs|range(3)|range(8)» for y in «ys|range(5)»]
«passed|found» = any(«score|x» > «50|limit» for «score|x» in «scores|marks»)
flat = [cell for row in «grid|board|table» for cell in row]
«=clean|numbers» = [«=line.strip()|int(line)» for line in «file|lines|text» if line]
inverse = {v: k for k, v in «codes|lookup|pairs».items()}
"""),
}

CPP = {
"decl": ("Types and declarations", """
int «count|score|index|lives» = «0|3|100»;
double «speed|voltage|mass|angle» = «0.0|3.3|9.81»;
const int «MAX_USERS|LED_PIN|BUFFER_SIZE» = «8|13|256»;
std::string «name|city|label» = "«Maya|Saskatoon|ready»";
bool is«Ready|Open|Empty» = «true|false»;
char «grade|letter|key» = '«A|x|q»';
unsigned long «start|last|now»Time = «0|millis()»;
auto «total|ratio|half» = «a + b|x / y|size / 2»;
int «=marks|pins|data»[«5|10»] = {«=70, 85, 92|4, 5, 13|0»};
constexpr double «=PI|GRAVITY|OHMS» = «=3.14159|9.80665|220.0»;
enum class «State|Mode» { «Idle, Running, Done|Off, Slow, Fast» };
std::vector<«int|double|std::string»> «values|readings|names»;
"""),
"cond": ("Conditions and operators", """
if («score|temp|speed» «>=|<=|==» «limit|100|target») {
} else if («score|temp|speed» > «50|minimum») {
if («=x|index|row» >= 0 && «=x|index|row» < «=width|size|rows») {
if (!«ready|found|connected» || «tries|errors» > «3|5») {
return «=a|x|left» «<|>» «=b|y|right» ? «=a|x|left» : «=b|y|right»;
switch («state|mode|choice») {
case «1|2|State::Idle|'q'»: «stop();|start();|return 0;|break;»
if («number|year|i» % «2|4|10» == 0) {
bool «inside|valid|safe» = «x > 0 && x < 10|age >= 18|!alarm && doorShut»;
if («flags|status|bits» & (1 << «n|bit|3»)) {
«flags|mask» «+=|&=|^=» «0x01|0xFF|bit»;
"""),
"loops": ("Loops", """
for (int «i|n|row|col» = 0; «i|n|row|col» < «10|size|count|8»; ++«i|n|row|col») {
for (int i = «n|size» - 1; i >= 0; --i) {
for (const auto& «=name|item|value|word» : «=names|items|values|words») {
while («=low|left» «<=|<» «=high|right») {
while («tries|lives|fuel|steps»-- > 0) {
do { «=roll();|step();|n /= 2;» } while («=total < 21|!done|n > 0»);
for (int i = 0, j = «n|size» - 1; i < j; ++i, --j) {
if («value|line|key» == «0|target|"quit"») «break|continue»;
total += «=values|prices|grid[r]»[«=i|i|c»];
for («double|float» t = 0; t < «1.0|limit»; t += «0.1|dt») {
while (std::cin >> «number|word|age») {
while (std::getline(«std::cin|file|input», line)) {
"""),
"funcs": ("Functions", """
int «add|largest|gcd|lcm»(int a, int b) {
double «area|average|volume»(double «=width|x|r», double «=height|y|h») {
void «printMenu|reset|blink»(«|int times|int pin») {
bool «isPrime|isEven|isLeap»(int «n|value|year»);
return «a + b|width * height|b == 0 ? a : gcd(b, a % b)|total / count|x < 0 ? -x : x»;
int «result|answer|best» = «add|largest|gcd»(«3, 4|x, y|a, b»);
void «swapInts|order»(int& a, int& b) {
double «mean|spread»(const std::vector<double>& «values|xs») {
std::string «greet|label»(const std::string& «name|text») {
return n «<= 1|== 0» ? 1 : n * factorial(n - 1);
int power(int base, int exponent = «2|3») {
int main() {
long «factorial|fibonacci|digits»(int n) {
static int «calls|nextId»() {
double «clampTo|scale»(double x, double low, double high);
"""),
"ptr": ("Pointers and references", """
int* «p|ptr|cursor» = &«value|score|count»;
*«p|ptr|cursor» = «42|0|*other + 1»;
int& «ref|alias|current» = «value|scores[0]|grid[r][c]»;
if («node|ptr|head» «!=|==» nullptr) {
«node|current|cursor» = «node|current|cursor»->next;
auto «=robot|node|buffer» = std::make_unique<«=Robot|Node|Buffer»>(«|5|id»);
std::shared_ptr<«Sensor|Node|Shape»> «a|shared|copy»;
Node* «next|temp|prev» = «node|head»->«next|left|right»;
delete «node|temp|old»;
int* «data|block» = new int[«size|n|16»];
delete[] «data|block»;
std::cout << *«p|ptr|it» << "«ok|, |done»";
const char* «text|label» = "«hello|ready»";
"""),
"classes": ("Classes", """
class «Robot|Sensor|Account|Timer» {
class «=Circle|Truck|Dog|Motor» : public «=Shape|Vehicle|Animal|Device» {
explicit «Sensor|Timer|Button»(int «pin|limit») : «pin|limit»_(«pin|limit») {}
virtual double «area|cost|speed»() const = 0;
double «area|cost|speed»() const override {
struct «Point|Reading|Student» {
double «balance|speed|x»_ = 0.0;
void «=deposit|move|withdraw»(double «=amount|distance|amount») {
int «size|level|count»() const { return «size|level|count»_; }
virtual ~«Shape|Vehicle|Device»() = default;
«=Robot|Timer|Account» «first|spare|mine»(«="Bolt"|10|id»);
«robot|timer|account».«start|reset|print»();
this->«speed|name|level» = «speed|name|level»;
bool operator==(const «Point|Student»& other) const {
void set«=Name|Speed|Level»(«=const std::string&|double|int» «=name|speed|level»);
friend std::ostream& operator<<(std::ostream& out, const «Point|Student»& p);
static int «=robots|timers|accounts»Made;
«public|private|protected»:
~«Buffer|Sensor|Timer»() { «stop|release|close»(); }
"""),
"std": ("The standard library", """
#include <«vector|string|iostream|algorithm|map|cmath»>
std::sort(«v|names|scores».begin(), «v|names|scores».end());
«values|names|queue».push_back(«x|name|42»);
std::map<std::string, «int|double»> «ages|counts|stock»;
++«counts|votes»[«word|name|key»];
std::cout << "«=Total|Speed|Score»: " << «=total|speed|score» << std::endl;
auto it = std::find(«v|names».begin(), «v|names».end(), «x|target»);
int «=best|worst» = *std::«=max|min»_element(v.begin(), v.end());
double «=root|hyp|size|wave» = std::«=sqrt|sqrt|abs|sin»(«=x|a * a + b * b|x|t»);
std::cin >> «age|name|width >> height»;
if («ages|stock|seen».count(«name|key|id») > 0) {
std::swap(«a, b|v[i], v[j]»);
std::string «name|word|line» = std::to_string(«n|score|42»);
«v|names|scores».«clear|pop_back|size»();
std::reverse(«v|word|names».begin(), «v|word|names».end());
int sum = std::accumulate(«v|data».begin(), «v|data».end(), 0);
"""),
"tmpl": ("Templates and lambdas", """
template <typename «T|Value|Item»>
template <typename T, int «Size|N»>
T «=smallest|largest»(T a, T b) { return a «=<|>» b ? a : b; }
auto «=square|twice|half» = [](«int|double|float» x) { return x «=* x|* 2|/ 2»; };
auto «byAge|byScore|byName» = [](const auto& a, const auto& b) {
std::for_each(v.begin(), v.end(), [&](int x) { «sum|total» += x; });
auto «isBig|over» = [«limit|&»](int x) { return x > limit; };
«Stack|Queue|Box»<«=int|double|char»> «=numbers|prices|letters»;
int n = std::count_if(v.begin(), v.end(), «isBig|isEven»);
std::function<«int(int)|void()|double(double)»> «action|rule»;
void «show|print»(const std::vector<T>& «items|values») {
template <typename... «Args|Parts»>
auto «addTax|scaled» = [rate](double x) { return x * «rate|(1 + rate)»; };
std::sort(v.begin(), v.end(), [](int a, int b) { return a «<|>» b; });
template <> void «show|print»<bool>(bool «value|x»);
auto «first|top» = «items|stack».template get<«0|1»>();
«largest|smallest|show»<«int|double|char»>(«3, 7|a, b|x, y»);
using «Grid|Table» = std::vector<std::vector<«int|char»>>;
"""),
}


def expand(pattern):
    """Every line a pattern can make. A choice repeated in one line keeps the same pick, so names match."""
    pieces = re.split("«(.*?)»", pattern)
    keys = ["=" if c.startswith("=") else c for c in pieces[1::2]]        # "=" choices move together
    options = [c.lstrip("=").split("|") if k == "=" else c.split("|") for c, k in zip(pieces[1::2], keys)]
    order = list(dict.fromkeys(keys))
    size = {k: min(len(o) for o, kk in zip(options, keys) if kk == k) for k in order}
    for picks in itertools.product(*(range(size[k]) for k in order)):
        at = dict(zip(order, picks))
        yield "".join(t + (options[n][at[keys[n]]] if n < len(keys) else "") for n, t in enumerate(pieces[::2]))


def lines_for(topic, patterns, rng):
    pools = []
    for pattern in patterns.strip().split("\n"):
        made = sorted(set(expand(pattern)))
        rng.shuffle(made)
        pools.append([m for m in made if 3 <= len(m) <= 64])
    out = []
    for row in itertools.zip_longest(*pools):
        out += [line for line in row if line and line not in out]
    if len(out) < AT_LEAST:
        raise SystemExit(f"{topic}: only {len(out)} lines, add patterns")
    return out[:PER_TOPIC]


def main():
    rng = random.Random(247)
    data = {lang: {k: {"name": name, "lines": lines_for(k, pats, rng)} for k, (name, pats) in topics.items()}
            for lang, topics in (("py", PY), ("cpp", CPP))}
    OUT.write_text("window.KG_LINES=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(sum(len(t["lines"]) for l in data.values() for t in l.values()), "lines written")


if __name__ == "__main__":
    main()
