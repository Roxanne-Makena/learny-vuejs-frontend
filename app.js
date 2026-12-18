var app = new Vue ({
    el: '#app',
    data: {
        sitename: "Learny",
        serverURL: "https://m01033524-learny-53v1.onrender.com",
        courses: [],
        cart:[],
        showCourses: true,
        customerDetails: {
            firstName: '',
            lastName: '',
            phone: '',
            address: '',
            postcode: '',
            country: '',
            paymentMethod: "Bank/Credit Card",
        },
        countries: [
            'United Kingdom',
            'United Arab Emirates',
            'Kenya',
            'United States',
            'Pakistan',
            'Australia',
            'India',
            'Nigeria',
            'South Africa'
        ],
        displayedCourses: [],
        sortAttribute: "rating",
        sortDirection: "descending",   
        searchValue: '',
        orders: [],
        teachers: [],
    },

    created() {
        this.fetchCourses();
        this.fetchTeachers();
    },

    methods: {
        fetchCourses() {
            console.log("Fetching courses from server to display...");
            var vueApp = this;
            
            fetch(vueApp.serverURL + "/lessons").then(
                function handleGetLessons(response) {
                    response.json().then(
                        function handleLessonsData(lessons) {
                            vueApp.courses = lessons;
                            vueApp.displayedCourses = lessons.slice(0);
                            vueApp.sortCourses(vueApp.sortAttribute, vueApp.sortDirection);
                            console.log(lessons);
                        });
                }
            )

            this.showCourses = true;
        },

        fetchOrderOnCheckout () {
            console.log("Saving new order to orders collection in db...");
            var vueApp = this;
            var newOrder = {
                customerName: vueApp.customerDetails.firstName + " " + vueApp.customerDetails.lastName,
                phone: vueApp.customerDetails.phone,
                customerAddress: vueApp.customerDetails.address + ", " + vueApp.customerDetails.postcode + ", " + vueApp.customerDetails.country,
                paymentMethod: vueApp.customerDetails.paymentMethod,
                totalSpacesBooked: vueApp.cartItemCount,
                orderTotal: vueApp.cartTotal,
                orderDate: new Date().toISOString(),
                lessons: vueApp.cart.map(function (cartItem) {
                    return {
                        lessonID: cartItem._id,
                        title: cartItem.title,
                        quantity: cartItem.quantity,
                        total: cartItem.total
                    };
                })
            };

            fetch(vueApp.serverURL + "/collection/orders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(newOrder)
            }).then(
                function handlePostOrder(response) {
                    response.json().then(
                        function handleOrderSaved(savedOrder) {
                            vueApp.fetchSpacesAvailableAfterCheckout();
                            console.log(savedOrder);
                        });
                }
            );
        },

        fetchSpacesAvailableAfterCheckout() {
            console.log("Fetching remaining available spaces to modify course data in db...");
            var vueApp = this;
            var spacesAvailableChanges = [];

            vueApp.cart.forEach(function handleCourseData(lesson) {
                var courseInCart = vueApp.isCourseInCart(lesson);

                if (courseInCart) {
                    var remainingSpaces = {
                        spacesAvailable: lesson.spacesAvailable - lesson.quantity
                    };

                    var updatedSpaces = fetch(vueApp.serverURL + "/lessons/" + lesson._id, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(remainingSpaces)
                    }).then(
                        function handlePutLesson(response) {
                            return response.json().then(
                                function handleLessonUpdated(msg) {
                                    console.log(msg);
                                });
                        }
                    );

                    spacesAvailableChanges.push(updatedSpaces);
                }
            });

            Promise.all(spacesAvailableChanges).then(
                function handleAllSpacesUpdated() {
                    alert("Checkout complete!");
                    vueApp.cart = [];
                    vueApp.showCoursePage();
                });
        },

        showCartPage() {
            this.showCourses = this.showCourses ? false : true;
        },

        showCoursePage () {
            this.fetchCourses();
            this.showCourses = true;
        },

        canAddToCart(course) {
            return course.spacesAvailable > 0;
        },

        isCourseInCart(course) {
            return this.cart.find(function(item) {
                    return item._id === course._id;
                });
        },

        addToCart(course) {
            if (this.canAddToCart(course)) {
                
                let courseInCart = this.isCourseInCart(course);

                if (courseInCart) {
                    courseInCart.quantity++;
                    courseInCart.total = courseInCart.price * courseInCart.quantity;
                } else {
                    this.cart.push({
                        _id: course._id,
                        lessonID: course.id,
                        image: course.image,
                        title: course.title,
                        description: course.description,
                        location: course.location,
                        price: course.price,
                        spacesAvailable: course.spacesAvailable,
                        rating: course.rating,
                        quantity: 1,
                        total: course.price
                    });
                }
                course.spacesAvailable--;
            }
            // console.log(this.cart);
            console.log(JSON.stringify(this.cart, null, 2));
        },

        isValidPhone () {
            const phoneOrder = /^[0-9]+$/;
            const phoneLength = this.customerDetails.phone.length >= 10;
            return phoneOrder.test(this.customerDetails.phone) && phoneLength;
        },

        isValidFirstName() {
            const nameOrder = /^[A-Za-z-' ]+$/;
            return nameOrder.test(this.customerDetails.firstName);
        },

        isValidLastName() {
            const nameOrder = /^[A-Za-z-']+$/;
            return nameOrder.test(this.customerDetails.lastName);
        },

        isValidName() {
            return this.isValidFirstName() && this.isValidLastName();
        },

        sortCourses(attr, dir) {
            this.sortAttribute = attr;
            this.sortDirection = dir;

            let coursesArray = this.courses.slice(0);

            function compare (a,b) {
                let valueA;
                let valueB;

                switch(attr) {
                    case "title":
                        valueA = a.title;
                        valueB = b.title;
                        break;
                    
                    case "location":
                        valueA = a.location;
                        valueB = b.location;
                        break;

                    case "price":
                        valueA = a.price;
                        valueB = b.price;
                        break;

                    case "spacesAvailable":
                        valueA = a.spacesAvailable;
                        valueB = b.spacesAvailable;
                        break;
                    
                    case "rating":
                        valueA = a.rating;
                        valueB = b.rating;
                        break;
                }

                if (valueA > valueB) {
                    return dir === "ascending" ? 1 : -1;
                }

                if (valueA < valueB) {
                    return dir === "ascending" ? -1 : 1;
                }
                return 0;
            }
            this.displayedCourses = coursesArray.sort(compare);
        },

        resetSort() {
            this.displayedCourses = this.courses.slice(0);
            this.sortAttribute = "rating";
            this.sortDirection = "descending";
        },

        removeFromCart(course) {
            let courseInCart = this.isCourseInCart(course);

            if (courseInCart) {
                let courseInMainList = this.courses.find(
                    function(subj) {
                        return subj.title === courseInCart.title;
                });
                courseInMainList.spacesAvailable++; 
                
                courseInCart.quantity--;
                courseInCart.total= courseInCart.price * courseInCart.quantity;

                if(courseInCart.quantity === 0) {
                    let cartIndex = this.cart.indexOf(courseInCart);
                    this.cart.splice(cartIndex, 1);  
                }
            }
            
            console.log(JSON.stringify(this.cart, null, 2));
        },

        searchFor(value) {
            let searchValue = value.toLowerCase().trim();

            this.displayedCourses = this.courses.filter(course => {
                return course.title.toLowerCase().includes(searchValue) ||
                    course.location.toLowerCase().includes(searchValue) ||
                    this.teachers.some(teacher => {
                        return teacher.lessonIDs.includes(course._id) && 
                            teacher.firstName.toLowerCase().includes(searchValue) ||
                            teacher.lastName.toLowerCase().includes(searchValue);
                        });
                });
        },

        fetchTeachers() {
            console.log("Fetching teachers from server...");
            var vueApp = this;

            fetch(vueApp.serverURL + "/collection/teachers").then(
                function handleGetTeachers(response) {
                    response.json().then(
                        function handleTeachersData(teachersFromServer) {
                            vueApp.teachers = teachersFromServer;
                            console.log(teachersFromServer);
                        });
                }
            );
        },

        teacherNamesOfCourse(course) {
            return this.teachers
                .filter(function teachesCourse(teacher) {
                    return teacher.lessonIDs.includes(course._id);
                })
                .map(function getFullName(teacher) {
                    return teacher.firstName + " " + teacher.lastName;
                })
                .join(", ");
        },
    },

    computed: {
        cartItemCount() {
            const initialValue = 0;

            return this.cart.reduce(function(itemCount, course){
                return itemCount + course.quantity;
            }, initialValue);
        },

        cartTotal() {
            const initialTotal = 0;

            return this.cart.reduce(function(sumTotal, course){
                return sumTotal + course.total;
            }, initialTotal);
        },

        checkoutEnabled() {
            return this.isValidName() && this.isValidPhone();
        },
    }
});