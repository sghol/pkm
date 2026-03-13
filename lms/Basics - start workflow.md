
I am building an multi tenant LMS (Learning management system). 
My goals for the project are:
- Separate front and back completely. putting back in one git repo and front in another git repo.
- Speed and Performance is highly valued. I would like my user's don't experience any delay not in the back and not the front.  
- Easy scaleablity and maintaining 
- No dependency if it possiable.
- Go will be serve in the back-end and JavaScript in Front-end. 
The features I plan to work on.
Core features like:
  - Memeber management, managers, personals, students, teachers
  - course management
  - classroom management 
  - grading system
  - enrollment and assignments Management 
  - Messaging between members
  - Sending sms by manager
  - different subscribtion plan, our system could be brought by manager or unlock different part of the app by students.
  - and many more features which is common in an lms system which i don't know at the moment.

Near Future plan:
- extend system to support other tenant like universities and academies.
- Web view app or pwa or Mobile app
- Multi choice exam system.

We have an old lms system which wouldn't meet our requirements. It is only build to manage schools and it is slow, build with APS.NET 4.0 and it is full of bugs. That is the reason we need new system.  

The current system is slow to create for report card in pdf form for a classroom students or a for whole school. My first mission is to fix this and find a way to create this pdf file as fast as possible. 

The second problem we don't have good messaging system I can see we don't even have messaging at all so we need to solve this too. 

We don't have SEO need in this app because our user's redirect to their dashboard and it's private and their do what they allowed to do. So I think SPA in front is suitable option for me. 

At the moment I need a good project structure to manage every feature of the app in front and back. I research a bit an came a cross modular monolith approach which I think statistic my requirement and it is not complex like other architecture and give me starting. 

Although I have time but can't waste a lot of time I need to finish the first phase in 1 months. The first phase is:
* Full authentication and authorization system for our system 
- Manage school: superuser, student, teach, staff, and admin management. each of this user have right to do some action.
- Other features that school have to had is course, classroom, assignment, enrollment, and attendance  and other usual features in school
- After all those a fast report card creation mechanism 

Also I am creating central_db for shared part of the app and create a separate db for each tenant type for example one db for university and one for academy. at the moment we focused on these educational institution. 

So based on this long information I would like to get some plan to to this project could you help on this?